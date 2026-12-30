#!/bin/zsh
# Double-click to play: serves the web folder on this computer and opens the game in the browser.
cd "$(dirname "$0")/web" || exit 1
P=8377; while lsof -i :$P >/dev/null 2>&1; do P=$((P+1)); done
(sleep 1; open "http://localhost:$P") &
exec python3 -c "
import http.server, sys
class S(http.server.ThreadingHTTPServer): request_queue_size = 128
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
print('Aluthgama rawuma: http://localhost:$P  (close this window to stop)')
S(('127.0.0.1', $P), H).serve_forever()"
