# Serves the site the way Vercel does here: cleanUrls (/x.html → 308 /x, /x → x.html) and the vercel.json
# headers for exact paths such as /app-verify. Local testing only.  Usage: python3 scripts/serve_like_vercel.py . 5174
import http.server, json, os, sys
root, port = sys.argv[1], int(sys.argv[2])
cfg = json.load(open(os.path.join(root, 'vercel.json')))
extra = {h['source']: [(x['key'], x['value']) for x in h['headers']] for h in cfg['headers'] if '(' not in h['source']}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=root, **k)
    def do_GET(self):
        path = self.path.split('?')[0]
        if path.endswith('.html') and path != '/index.html':
            self.send_response(308); self.send_header('Location', path[:-5]); self.end_headers(); return
        if path != '/' and '.' not in os.path.basename(path) and os.path.isfile(os.path.join(root, path.lstrip('/') + '.html')):
            self.path = path + '.html' + (self.path[len(path):])
            self._extra = extra.get(path, [])
        return super().do_GET()
    def end_headers(self):
        for k, v in getattr(self, '_extra', []): self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
