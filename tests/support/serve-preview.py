#!/usr/bin/env python3
"""Loopback test server for our exact and trailing-star Pages header rules.
Not a Cloudflare emulator or a production server. Reject unexpected syntax.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import gzip
import io
import sys

TEXT_TYPES = {".html", ".css", ".js", ".mjs", ".json", ".svg", ".xml", ".txt", ".webmanifest"}

if len(sys.argv) != 3:
    raise SystemExit("usage: serve-preview.py PORT DIST")
port = int(sys.argv[1])
if not 1024 <= port <= 65535:
    raise SystemExit("invalid port")
dist = Path(sys.argv[2]).resolve(strict=True)
rules = []
current = None
for raw in (dist / "_headers").read_text(encoding="utf-8").splitlines():
    line = raw.strip()
    if not line or line.startswith("#"):
        continue
    if not raw[0].isspace():
        if not line.startswith("/") or ("*" in line and not (line.endswith("*") and line.count("*") == 1)):
            raise ValueError("unsupported Pages pattern")
        current = (line, [])
        rules.append(current)
    else:
        if current is None or ":" not in line:
            raise ValueError("invalid header rule")
        name, value = line.split(":", 1)
        current[1].append((name, value.strip()))

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(dist), **kwargs)

    def send_head(self):
        if Path(self.translate_path(self.path)).resolve() == dist / "_headers":
            self.send_error(404)
            return None
        target = Path(self.translate_path(self.path))
        # Model the custom static Pages 404 for missing resources, preserving HTTP
        # status. Never emulate the Pages SPA fallback with a successful response.
        if not target.exists() and (dist / "404.html").is_file():
            body = (dist / "404.html").open("rb")
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str((dist / "404.html").stat().st_size))
            self.end_headers()
            return body
        # Pages compresses text responses; serving them raw made the lab model
        # transfer ~4x the bytes production sends. gzip is stdlib and weaker than
        # Pages' brotli, so the lab stays conservative. Binary assets stay raw.
        if target.is_dir():
            target = target / "index.html"
        if (
            target.is_file()
            and target.suffix in TEXT_TYPES
            and "gzip" in self.headers.get("Accept-Encoding", "")
        ):
            body = gzip.compress(target.read_bytes(), 6, mtime=0)
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(str(target)))
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return io.BytesIO(body)
        return super().send_head()

    def end_headers(self):
        path = unquote(urlsplit(self.path).path)
        matched = {}
        for pattern, pairs in rules:
            if path == pattern or (pattern.endswith("*") and path.startswith(pattern[:-1])):
                for name, value in pairs:
                    key = name.lower()
                    if key in matched:
                        # Pages joins repeated header values with a comma.
                        # Only CSP overlap is intentional in this test fixture:
                        # the browser enforces both independent policies.
                        if key != "content-security-policy":
                            raise ValueError("ambiguous overlapping header " + name)
                        previous_name, previous_value = matched[key]
                        matched[key] = (previous_name, previous_value + ", " + value)
                    else:
                        matched[key] = (name, value)
        for name, value in matched.values():
            self.send_header(name, value)
        super().end_headers()

class Server(ThreadingHTTPServer):
    # Python's default listen backlog is 5. On Windows a full backlog refuses new
    # connections (ECONNREFUSED) instead of letting the client retry, so a burst of
    # browser connections on a busy machine failed a test. Linux CI was unaffected.
    request_queue_size = 128

Server(("127.0.0.1", port), Handler).serve_forever()
