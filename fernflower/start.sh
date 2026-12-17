#!/bin/sh
# FernFlower - local server for Spotify login and online lyrics (macOS / Linux)
cd "$(dirname "$0")"
echo "FernFlower is running at http://127.0.0.1:5173/  (Ctrl+C to stop)"
( sleep 1; (command -v open >/dev/null && open http://127.0.0.1:5173/) || (command -v xdg-open >/dev/null && xdg-open http://127.0.0.1:5173/) ) &
python3 -m http.server 5173 --bind 127.0.0.1
