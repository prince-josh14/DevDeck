#!/bin/bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
PYTHON="$(command -v python3 || true)"
if [[ -z "$PYTHON" ]]; then echo "Install Python 3 from https://www.python.org/downloads/macos/"; exit 1; fi
"$PYTHON" -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
echo "DevDeck dependencies installed. Run ./start-macos.command"
