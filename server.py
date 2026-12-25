#!/usr/bin/env python3
"""DevDeck local server. Python execution is Docker-isolated; tool APIs stay on loopback."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import base64, json, os, re, shutil, subprocess, sys, tempfile, uuid

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
MAX_BODY = 512 * 1024


def require_module(module, package=None):
    try:
        return __import__(module)
    except ImportError as exc:
        package = package or module
        raise RuntimeError(f"Missing optional tool dependency '{package}'. Install once with: python -m pip install -r requirements.txt") from exc


def ean13_svg(raw):
    """Generate a standards-compliant EAN-13 SVG with checksum validation."""
    digits = re.sub(r"\s+", "", str(raw))
    if not digits.isdigit() or len(digits) not in (12, 13):
        raise ValueError("EAN-13 requires 12 digits (checksum is added) or 13 digits (checksum is checked).")
    if len(digits) == 12:
        check = (10 - sum(int(digits[i]) * (1 if i % 2 == 0 else 3) for i in range(12)) % 10) % 10
        digits += str(check)
    else:
        check = (10 - sum(int(digits[i]) * (1 if i % 2 == 0 else 3) for i in range(12)) % 10) % 10
        if int(digits[-1]) != check:
            raise ValueError(f"Invalid EAN-13 checksum. Expected final digit {check}.")
    L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
    G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
    R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100']
    parity = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
    first = int(digits[0]); bits = '101'
    for i, d in enumerate(digits[1:7]): bits += (L if parity[first][i] == 'L' else G)[int(d)]
    bits += '01010'
    for d in digits[7:]: bits += R[int(d)]
    bits += '101'
    module, quiet, bar_h, total_h = 2, 9, 78, 108
    x0 = quiet * module
    bars = []
    for i, bit in enumerate(bits):
        if bit == '1':
            h = bar_h + (10 if i < 3 or 45 <= i < 50 or i >= 92 else 0)
            bars.append(f'<rect x="{x0+i*module}" y="4" width="{module}" height="{h}"/>')
    width = (len(bits) + 2*quiet) * module
    return digits, (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{total_h}" viewBox="0 0 {width} {total_h}" role="img" aria-label="EAN-13 barcode {digits}">'
                    f'<rect width="100%" height="100%" fill="white"/><g fill="black">{"".join(bars)}</g>'
                    f'<text x="{width/2}" y="101" text-anchor="middle" font-family="monospace" font-size="13" fill="black">{digits}</text></svg>')


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[DevDeck] " + fmt % args)

    def reply(self, data, status=200):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > MAX_BODY:
            raise ValueError("Request body is too large (512 KB maximum).")
        return json.loads(self.rfile.read(length) or b"{}")

    def do_POST(self):
        try:
            data = self.read_json()
            if self.path == "/api/python":
                return self.run_python(data)
            if self.path == "/api/tools/format":
                return self.format_code(data)
            if self.path == "/api/tools/yaml":
                return self.yaml_tool(data)
            if self.path == "/api/tools/json-schema":
                return self.validate_schema(data)
            if self.path == "/api/tools/qr":
                return self.make_qr(data)
            if self.path == "/api/tools/markdown":
                return self.markdown_tool(data)
            if self.path == "/api/tools/barcode":
                digits, svg = ean13_svg(data.get("text", ""))
                return self.reply({"format": "EAN-13", "value": digits, "svg": svg})
            return self.send_error(404)
        except ValueError as exc:
            return self.reply({"error": str(exc)}, 400)
        except RuntimeError as exc:
            return self.reply({"error": str(exc)}, 503)
        except Exception as exc:
            return self.reply({"error": f"Tool error: {exc}"}, 400)

    def format_code(self, data):
        source = data.get("source", "")
        if not isinstance(source, str) or len(source) > 200_000:
            raise ValueError("Source must be text under 200 KB.")
        kind = data.get("kind")
        if kind == "html":
            bs4 = require_module("bs4", "beautifulsoup4")
            result = bs4.BeautifulSoup(source, "html.parser").prettify(formatter="minimal")
        elif kind == "javascript":
            jsbeautifier = require_module("jsbeautifier")
            result = jsbeautifier.beautify(source)
        elif kind == "css":
            cssbeautifier = require_module("cssbeautifier")
            result = cssbeautifier.beautify(source)
        elif kind == "sql":
            sqlparse = require_module("sqlparse")
            result = sqlparse.format(source, reindent=True, keyword_case="upper", indent_width=2)
        else:
            raise ValueError("Unsupported formatter. Choose html, javascript, css, or sql.")
        return self.reply({"result": result})

    def yaml_tool(self, data):
        yaml = require_module("yaml", "PyYAML")
        operation = data.get("operation")
        source = data.get("source", "")
        if not isinstance(source, str) or len(source) > 200_000:
            raise ValueError("YAML/JSON input must be text under 200 KB.")
        if operation in ("validate", "to-json"):
            value = yaml.safe_load(source)
            if operation == "validate":
                return self.reply({"valid": True, "result": "Valid YAML. Parsed successfully with PyYAML."})
            return self.reply({"result": json.dumps(value, ensure_ascii=False, indent=2)})
        if operation == "from-json":
            value = json.loads(source)
            return self.reply({"result": yaml.safe_dump(value, allow_unicode=True, sort_keys=False, default_flow_style=False)})
        raise ValueError("Unsupported YAML operation.")

    def validate_schema(self, data):
        jsonschema = require_module("jsonschema")
        try:
            schema = data.get("schema")
            instance = data.get("instance")
            jsonschema.Draft202012Validator.check_schema(schema)
            errors = sorted(jsonschema.Draft202012Validator(schema).iter_errors(instance), key=lambda e: list(map(str, e.absolute_path)))
            if errors:
                return self.reply({"valid": False, "errors": [{"path": "/" + "/".join(map(str, e.absolute_path)), "message": e.message} for e in errors[:100]]})
            return self.reply({"valid": True, "result": "Valid: the JSON instance matches the JSON Schema (Draft 2020-12)."})
        except jsonschema.SchemaError as exc:
            raise ValueError("Invalid JSON Schema: " + exc.message)

    def markdown_tool(self, data):
        markdown = require_module("markdown", "Markdown")
        source = data.get("source", "")
        if not isinstance(source, str) or len(source) > 200_000:
            raise ValueError("Markdown input must be text under 200 KB.")
        html = markdown.markdown(source, extensions=["extra", "sane_lists", "toc", "fenced_code"])
        # Rendered in a sandboxed iframe by the client; no scripts are enabled there.
        return self.reply({"html": html})

    def make_qr(self, data):
        qrcode = require_module("qrcode")
        from qrcode.image.svg import SvgPathImage
        text = data.get("text", "")
        if not isinstance(text, str) or not text.strip():
            raise ValueError("Enter text or a URL to encode.")
        if len(text.encode("utf-8")) > 2900:
            raise ValueError("QR payload is too large. Keep it below 2,900 UTF-8 bytes.")
        qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=4)
        qr.add_data(text)
        qr.make(fit=True)
        image = qr.make_image(image_factory=SvgPathImage)
        from io import BytesIO
        buf = BytesIO(); image.save(buf)
        return self.reply({"svg": buf.getvalue().decode("utf-8"), "bytes": len(text.encode("utf-8"))})

    def run_python(self, data):
        code = data.get("code", "")
        if not isinstance(code, str) or not code.strip():
            raise ValueError("Enter Python code to run.")
        if len(code.encode("utf-8")) > 16_384:
            return self.reply({"error": "Python input is limited to 16 KB."}, 413)
        docker = shutil.which("docker")
        if not docker:
            return self.reply({"error": "Secure Python mode requires Docker. Install Docker Desktop, start it, then run: docker pull python:3.13-alpine. DevDeck will not run Python directly on your computer."}, 503)
        image = "python:3.13-alpine"
        check = subprocess.run([docker, "image", "inspect", image], capture_output=True, text=True, timeout=5)
        if check.returncode != 0:
            return self.reply({"error": f"Docker image {image} is not installed. Run: docker pull {image}, then retry."}, 503)
        name = "devdeck-python-" + uuid.uuid4().hex[:12]
        with tempfile.TemporaryDirectory(prefix="devdeck-python-") as work:
            os.chmod(work, 0o777)
            cmd = [docker, "run", "--rm", "--name", name, "--network", "none", "--read-only", "--cap-drop", "ALL",
                   "--security-opt", "no-new-privileges", "--pids-limit", "48", "--memory", "128m", "--cpus", "0.50",
                   "--user", "65534:65534", "--tmpfs", "/tmp:rw,noexec,nosuid,size=16m", "--mount", f"type=bind,src={work},dst=/work,rw",
                   "--workdir", "/work", "--env", "PYTHONDONTWRITEBYTECODE=1", image, "python", "-I", "-c", code]
            try:
                p = subprocess.run(cmd, capture_output=True, text=True, timeout=10, shell=False)
                output = (p.stdout + p.stderr).strip()
                if len(output) > 12_000:
                    output = output[:12_000] + "\n… output truncated …"
                return self.reply({"output": output or f"Python finished (exit code {p.returncode})", "returncode": p.returncode, "sandbox": "Docker: no network, read-only root, limited memory/CPU/processes"})
            except subprocess.TimeoutExpired:
                subprocess.run([docker, "rm", "-f", name], capture_output=True, timeout=3)
                return self.reply({"error": "Execution timed out after 10 seconds. The container was stopped."}, 408)


if __name__ == "__main__":
    host = "127.0.0.1"
    requested = os.environ.get("DEVDECK_PORT")
    ports = [int(requested)] if requested else range(8765, 8796)
    server = None
    for port in ports:
        try:
            server = ThreadingHTTPServer((host, port), Handler)
            break
        except OSError:
            if requested:
                raise
    if server is None:
        raise SystemExit("No free DevDeck port found (tried 8765–8795). Set DEVDECK_PORT to a free port and retry.")
    url = f"http://{host}:{server.server_port}"
    print(f"DevDeck at {url}")
    print("Python execution is Docker-isolated; install optional format/QR dependencies with: python -m pip install -r requirements.txt")
    try:
        import webbrowser; webbrowser.open(url)
    except Exception:
        pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDevDeck stopped.")
    finally:
        server.server_close()
