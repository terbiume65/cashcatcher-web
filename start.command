#!/bin/zsh
# Double-click this file in Finder to start the local web port.
set -e
cd "$(dirname "$0")"

# If the game is already being served on the default port, just open it.
if curl -s --max-time 1 "http://127.0.0.1:8899/js/main.js" 2>/dev/null | grep -q "cashcatcher"; then
  open "http://127.0.0.1:8899/"
  exit 0
fi

PORT=8899
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

PYTHON="$(command -v python3 || true)"
if [ -z "$PYTHON" ]; then
  PYTHON="/usr/bin/python3"
fi

"$PYTHON" -m http.server "$PORT" --bind 127.0.0.1 >/tmp/cashcatcher-web.log 2>&1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1
open "http://127.0.0.1:$PORT/"
echo ""
echo "  大家来抢钱 · 网页复刻版"
echo "  http://127.0.0.1:$PORT/"
echo ""
echo "  服务器已启动。关闭此窗口或按 Ctrl+C 停止。"
echo "  日志：/tmp/cashcatcher-web.log"
echo ""
wait "$SERVER_PID"
