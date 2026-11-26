#!/usr/bin/env bash
# Linux/macOS launcher. Run: ./start.sh
set -e
cd "$(dirname "$0")"

if command -v curl >/dev/null 2>&1 && curl -s --max-time 1 "http://127.0.0.1:8899/js/main.js" 2>/dev/null | grep -q "cashcatcher"; then
  (command -v open >/dev/null 2>&1 && open "http://127.0.0.1:8899/") \
    || (command -v xdg-open >/dev/null 2>&1 && xdg-open "http://127.0.0.1:8899/" >/dev/null 2>&1) \
    || true
  exit 0
fi

PORT=8899
while (command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1); do
  PORT=$((PORT + 1))
done

echo "大家来抢钱 · 网页复刻版"
echo "http://127.0.0.1:$PORT/"
echo "Press Ctrl+C to stop."

python3 -m http.server "$PORT" --bind 127.0.0.1 &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT INT TERM

if command -v open >/dev/null 2>&1; then
  sleep 1
  open "http://127.0.0.1:$PORT/"
elif command -v xdg-open >/dev/null 2>&1; then
  sleep 1
  xdg-open "http://127.0.0.1:$PORT/" >/dev/null 2>&1 || true
fi

wait $PID
