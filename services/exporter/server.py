"""WeasyPrint PDF export service.

Renders the self-contained CV HTML produced by the Next.js app
(``renderStandaloneHtml``) to an A4/Letter PDF. WeasyPrint (Pango + HarfBuzz +
fontTools) shapes Arabic with real joining and writes logical-order Unicode
with clean ``ToUnicode`` maps, so Arabic text can be copied and extracted from
the PDF — something Chromium's print-to-PDF pipeline does not guarantee.

Endpoints:
  GET  /health  -> {"ok": true}
  POST /render  -> PDF bytes (JSON body {"html": "..."}, optional
                   ``x-export-secret`` header when EXPORTER_SECRET is set)
"""

from __future__ import annotations

import json
import os
import sys
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# On Windows, WeasyPrint needs the GTK/Pango DLLs. Either put them on PATH or
# point GTK3_BIN at the folder that contains libgobject-2.0-0.dll.
_gtk_bin = os.environ.get("GTK3_BIN", "").strip()
if _gtk_bin:
    os.environ["PATH"] = _gtk_bin + os.pathsep + os.environ.get("PATH", "")
    if hasattr(os, "add_dll_directory"):
        try:
            os.add_dll_directory(_gtk_bin)
        except OSError:
            pass

try:
    from weasyprint import HTML
except Exception as exc:  # pragma: no cover - startup diagnostics
    print(
        "[exporter] failed to import WeasyPrint: "
        f"{type(exc).__name__}: {exc}\n"
        "Install requirements.txt and make sure GTK3/Pango is installed (on Windows "
        "set GTK3_BIN to the GTK3 runtime bin folder).",
        file=sys.stderr,
    )
    raise

PORT = int(os.environ.get("PORT", "8080"))
SECRET = os.environ.get("EXPORTER_SECRET", "").strip()
MAX_BODY_BYTES = 2 * 1024 * 1024
BASE_URL = os.getcwd() + os.sep

# Serialise renders: WeasyPrint caches font configuration process-wide and one
# CV render takes ~0.2-1s, so a lock keeps concurrent exports predictable.
_render_lock = threading.Lock()


def render_pdf(html: str) -> bytes:
    with _render_lock:
        return HTML(string=html, base_url=BASE_URL).write_pdf()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "sirati-exporter/1.0"

    def log_message(self, fmt: str, *args) -> None:  # concise logs
        sys.stderr.write("[exporter] " + (fmt % args) + "\n")

    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("content-type", content_type)
        self.send_header("content-length", str(len(body)))
        self.send_header("cache-control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _send_text(self, status: int, message: str) -> None:
        self._send(status, message.encode("utf-8"), "text/plain; charset=utf-8")

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._send(200, b'{"ok":true}', "application/json")
        else:
            self._send_text(404, "not found")

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/render":
            self._send_text(404, "not found")
            return

        if SECRET and self.headers.get("x-export-secret", "") != SECRET:
            self._send_text(401, "unauthorized")
            return

        raw_length = self.headers.get("content-length")
        if raw_length is None:
            self._send_text(411, "length required")
            return
        try:
            length = int(raw_length)
        except ValueError:
            self._send_text(400, "invalid content-length")
            return
        if length < 0:
            self._send_text(400, "invalid content-length")
            return
        if length > MAX_BODY_BYTES:
            # Drain is unnecessary: HTTP/1.1 keep-alive will be closed below.
            self.close_connection = True
            self._send_text(413, "payload too large")
            return

        chunks = []
        remaining = length
        while remaining > 0:
            chunk = self.rfile.read(min(remaining, 65536))
            if not chunk:
                break
            chunks.append(chunk)
            remaining -= len(chunk)
        body = b"".join(chunks)
        if len(body) != length:
            self._send_text(400, "incomplete body")
            return

        try:
            payload = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_text(400, "invalid json")
            return

        html = payload.get("html") if isinstance(payload, dict) else None
        if not isinstance(html, str) or not html:
            self._send_text(400, "missing html")
            return

        try:
            pdf = render_pdf(html)
        except Exception:
            traceback.print_exc()
            self._send_text(500, "render failed")
            return

        self._send(200, pdf, "application/pdf")


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    server = Server(("0.0.0.0", PORT), Handler)
    print(f"[exporter] listening on :{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
