# Local dev server that disables browser caching, so edits show up on a normal refresh.
# Usage: python3 serve.py   → http://localhost:5173
import http.server

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

http.server.ThreadingHTTPServer(('', 5173), NoCache).serve_forever()
