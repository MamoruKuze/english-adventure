"""Local-only preview with automatic reload; Python standard library only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import hashlib
import json
import os
import re

ROOT = Path(__file__).resolve().parents[1]
RELOAD = b"""<script>
(() => {
  let version;
  let checking = false;
  setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      const response = await fetch('/__preview_version', {cache: 'no-store'});
      if (!response.ok) return;
      const next = await response.json();
      if (version !== undefined && next !== version) location.reload();
      version = next;
    } catch (_) {} finally { checking = false; }
  }, 1000);
})();
</script>"""


def version():
    digest = hashlib.sha256()
    for directory, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if not d.startswith('.') and d != 'node_modules' and d != '__pycache__')
        for name in sorted(files):
            path = Path(directory) / name
            if path.suffix.lower() in {'.html', '.css', '.js', '.json', '.svg', '.png', '.jpg', '.webp', '.mp4', '.mp3'}:
                try:
                    stat = path.stat()
                    digest.update(f'{path.relative_to(ROOT)}:{stat.st_mtime_ns}:{stat.st_size}'.encode())
                except FileNotFoundError:
                    pass
    return digest.hexdigest()


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_head(self):
        from io import BytesIO
        from urllib.parse import urlsplit
        route = urlsplit(self.path).path
        if route == '/__preview_version':
            body = json.dumps(version()).encode()
            content_type = 'application/json'
        else:
            if any(part.startswith('.') for part in Path(route).parts):
                self.send_error(404)
                return None
            path = Path(self.translate_path(self.path))
            if path.is_dir() and route.endswith('/'):
                path = path / 'index.html'
            # Browser video seeking requires byte ranges, as served by GitHub Pages.
            if path.suffix.lower() == '.mp4' and path.is_file() and self.headers.get('Range'):
                size = path.stat().st_size
                match = re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers['Range'])
                start, end = 0, size - 1
                if match and any(match.groups()):
                    first, last = match.groups()
                    if first:
                        start = int(first)
                        end = min(int(last), size - 1) if last else size - 1
                    else:
                        start = max(0, size - int(last))
                        if int(last) == 0:
                            start = size
                else:
                    start = size
                if start > end or start >= size:
                    self.send_response(416)
                    self.send_header('Content-Range', f'bytes */{size}')
                    self.send_header('Content-Length', '0')
                    self.end_headers()
                    return BytesIO()
                with path.open('rb') as source:
                    source.seek(start)
                    body = source.read(end - start + 1)
                self.send_response(206)
                self.send_header('Content-Type', 'video/mp4')
                self.send_header('Accept-Ranges', 'bytes')
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                return BytesIO(body)
            if path.suffix.lower() != '.html' or not path.is_file():
                return super().send_head()
            body = path.read_bytes()
            if b'</body>' in body:
                body = body.replace(b'</body>', RELOAD + b'</body>', 1)
            else:
                body = body.replace(b'</html>', RELOAD + b'</html>', 1) if b'</html>' in body else body + RELOAD
            content_type = 'text/html; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        return BytesIO(body)

    def log_request(self, code='-', size='-'):
        if self.path != '/__preview_version':
            super().log_request(code, size)


if __name__ == '__main__':
    handler = partial(PreviewHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8035), handler)
    except OSError as error:
        raise SystemExit(f'预览服务器无法启动：{error}。请先检查 8035 端口是否被占用。')
    print('预览：http://127.0.0.1:8035/courses/P35/ （自动刷新已开启）', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
