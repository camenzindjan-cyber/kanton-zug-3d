#!/usr/bin/env python3
"""Serve the project over loopback HTTP for local development/testing."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
server = ThreadingHTTPServer(('127.0.0.1', 8000), SimpleHTTPRequestHandler)
print('Kanton Zug 3D local server: http://127.0.0.1:8000/', flush=True)
print('Stop with Ctrl+C. This server does not modify project files.', flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
