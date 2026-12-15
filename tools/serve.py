"""Serve only Knowledge Studio over loopback, including its Pages project prefix."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "/-/"
SITE = "Knowledge_Studio_V4"


class StudioHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = unquote(urlsplit(path).path)
        if path == PREFIX or path == PREFIX + "index.html":
            return str(ROOT / "index.html")
        base = (ROOT / SITE).resolve()
        if path.startswith(PREFIX + SITE + "/"):
            target = (base / path[len(PREFIX + SITE + "/"):]).resolve()
            if target.is_relative_to(base):
                return str(target)
        return str(ROOT / ".missing-preview-resource")

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_head(self):
        if urlsplit(self.path).path == "/":
            self.send_response(302)
            self.send_header("Location", PREFIX)
            self.end_headers()
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def server(port, handler=StudioHandler):
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("environment", choices=["dev", "staging"])
    parser.add_argument("--port", type=int, help="use a distinct port per worktree")
    args = parser.parse_args()
    port = args.port if args.port is not None else {"dev": 4173, "staging": 4174}[args.environment]
    with server(port) as httpd:
        print(f"{args.environment} · http://127.0.0.1:{httpd.server_port}{PREFIX}", flush=True)
        httpd.serve_forever()
