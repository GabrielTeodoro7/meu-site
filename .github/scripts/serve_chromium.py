"""Serve the repository only on loopback for Playwright's Chromium suite."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class BrowserServer(ThreadingHTTPServer):
    # Two Chromium workers can open six connections per origin each.
    # Leave room for new connections during reloads and the readiness probe.
    request_queue_size = max(64, ThreadingHTTPServer.request_queue_size)


if __name__ == "__main__":
    with BrowserServer(("127.0.0.1", 8080), SimpleHTTPRequestHandler) as server:
        server.serve_forever()
