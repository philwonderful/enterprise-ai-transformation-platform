#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null; then exec python3 server.py; else open web/index.html; fi
