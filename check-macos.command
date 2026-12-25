#!/bin/sh
cd "$(dirname "$0")" || exit 1
echo "DevDeck macOS compatibility check"
echo "Hardware architecture: $(uname -m)"
if command -v sw_vers >/dev/null 2>&1; then sw_vers; fi
if command -v python3 >/dev/null 2>&1; then
  python3 --version
  python3 -c 'import sys,platform,ssl; print("Executable:",sys.executable); print("Machine:",platform.machine()); print("OpenSSL:",ssl.OPENSSL_VERSION)'
else
  echo "Python 3 is missing. Install a supported universal2 build from python.org."
  echo "https://www.python.org/downloads/macos/"
fi
