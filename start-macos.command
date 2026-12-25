#!/bin/bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
if [[ -x "$DIR/.venv/bin/python" ]]; then PYTHON="$DIR/.venv/bin/python"; else PYTHON="$(command -v python3 || true)"; fi
if [[ -z "${PYTHON:-}" ]]; then echo "Python 3 is required. Install it from https://www.python.org/downloads/macos/"; read -r -p "Press Enter to close…"; exit 1; fi
echo "DevDeck using: $PYTHON"
"$PYTHON" server.py
