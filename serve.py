import http.server
import socketserver
import os

CANDIDATE_PORTS = [5173, 5174, 8080, 8888, 3000, 0]
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


class ModuleHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript; charset=utf-8',
        '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml',
    }


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    httpd = None
    for port in CANDIDATE_PORTS:
        try:
            httpd = socketserver.TCPServer(('127.0.0.1', port), ModuleHTTPRequestHandler)
            break
        except OSError:
            continue
    if httpd is None:
        raise RuntimeError('Could not bind to any local port')
    bound_port = httpd.server_address[1]
    print(f'soom server running at http://localhost:{bound_port}', flush=True)
    with httpd:
        httpd.serve_forever()
