# DevDeck Portable Developer Toolbox

DevDeck is a local-first developer toolbox with **349 individual mini-apps**. Every tool folder has its own `index.html`, `style.css`, and `script.js`.

## Project structure

```text
DevDeck/
  index.html / styles.css / app.js / tools.js
  server.py                     Local API + Docker-isolated Python runner
  requirements.txt              Optional local engines for formatters, YAML, Markdown, QR
  install-dependencies-*        One-time Python dependency setup for each platform
  start-*                       Platform launchers
  tools/<tool-id>/{index.html,style.css,script.js}
```

## First-time setup

The dashboard itself runs in a modern browser. To enable the full parser/formatter/QR feature set, install the bundled Python dependencies once:

- **macOS:** `chmod +x install-dependencies-macos.command start-macos.command` then `./install-dependencies-macos.command`.
- **Linux:** `chmod +x install-dependencies-unix.sh start-unix.sh` then `./install-dependencies-unix.sh`.
- **Windows:** double-click `install-dependencies-windows.bat`.
- **Android Termux:** `pkg install python -y`, then `chmod +x install-dependencies-termux.sh start-termux.sh` and run `./install-dependencies-termux.sh`.

This creates a project-local `.venv` and installs packages from `requirements.txt`. The packages are stored locally after installation, so those engines can then run without contacting a CDN. Initial setup needs internet access to download Python packages. If you only want the browser-only tools, you can skip this step; optional server-backed tools will show a setup message until dependencies are installed.

## Run it

- **Windows:** run `start-windows.bat`.
- **macOS:** run `./start-macos.command` from Terminal.
- **Linux:** run `./start-unix.sh`.
- **Android Termux:** run `./start-termux.sh`.
- **Manual:** `.venv/bin/python server.py` (Windows: `.venv\Scripts\python.exe server.py`) or `python3 server.py` if no virtual environment exists.

DevDeck binds to `127.0.0.1` only and tries ports 8765–8795. It opens the chosen URL in your browser. Set `DEVDECK_PORT` to request one exact port.

## Specialized engines now included

- **HTML formatter:** BeautifulSoup HTML parser/serializer.
- **JavaScript formatter:** jsbeautifier.
- **CSS formatter:** cssbeautifier.
- **SQL formatter:** sqlparse.
- **YAML validator and YAML/JSON conversion:** PyYAML safe loader/dumper.
- **JSON Schema Validator:** Draft 2020-12 schema validation with jsonschema.
- **Markdown Previewer:** Python-Markdown with tables/extra syntax, rendered inside a sandboxed iframe.
- **QR Code Generator:** real QR encoding rendered as SVG with qrcode.
- **Barcode Generator:** EAN-13 SVG with checksum validation.
- **QR Code Scanner / Barcode Reader:** browser BarcodeDetector API using an uploaded/captured image. Current Chrome and Edge support is recommended; availability varies by browser and operating system.

QR and barcode SVG files can be downloaded from their tool pages. The barcode generator currently supports EAN-13, not every retail/industrial barcode symbology.

## Python-only terminal: Docker isolation

Python source is **never executed directly on the host**. Secure mode requires Docker Desktop/Engine and the `python:3.13-alpine` image. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) on macOS/Windows, or Docker Engine on Linux, start its daemon, then run once:

```bash
docker pull python:3.13-alpine
```

The runner uses a container with no network, read-only root filesystem, dropped Linux capabilities, `no-new-privileges`, a non-root UID, 128 MB memory, 0.5 CPU, a process limit, temporary writable workspace, and a 10-second timeout. It does not mount the Docker socket or your home directory. The API rejects non-Python shell endpoints and is bound to localhost.

This is substantially safer than host execution, but container isolation is not a mathematically perfect security boundary. Keep Docker updated and do not expose DevDeck's local server to the internet or an untrusted network. If Docker is unavailable, the runner fails closed and explains how to enable it; it will not silently fall back to unrestricted host Python.

## macOS / Apple Silicon

DevDeck is browser-based and is designed for modern Safari/Chrome/Firefox on Intel and Apple Silicon Macs. The local Python server runs on Python 3. Use a supported universal2 Python installer from [python.org](https://www.python.org/downloads/macos/) if needed. Installer compatibility depends on the specific Python release and macOS version. Do not replace or delete Apple's `/usr/bin/python3`.

If macOS blocks a `.command` file, extract the ZIP first and run `chmod +x` on the launcher. Do not disable Gatekeeper globally. The launcher is a shell script, not a signed native application.

## Notes and limitations

- All 349 catalog tools have separate mini-app folders. That does not mean every tool is a complete enterprise-grade product; several are generators, reference helpers, or lightweight workflows.
- The browser `BarcodeDetector` API is not available in every browser. QR/barcode scanning requires a supported browser and a local image or camera capture.
- QR, YAML, Markdown, and formatter features that use the local API need the one-time dependency setup above.
- Python execution requires Docker and the image above. It intentionally fails closed if they are unavailable.
- No tool input is sent to a third-party web service. The local server API remains on loopback.
