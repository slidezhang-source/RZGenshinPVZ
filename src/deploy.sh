#!/usr/bin/env bash
# 风起地 · 元素守卫战 一键部署（python3 内置静态服务器，免 root）
# 用法: ./deploy.sh [端口号]，默认 5173
set -euo pipefail

PORT="${1:-5173}"
if [[ $# -gt 1 || ! "$PORT" =~ ^[0-9]{1,5}$ ]]; then
  echo "用法: $0 [端口号]   例: $0 8080" >&2
  exit 1
fi
PORT=$((10#$PORT))
if (( PORT < 1 || PORT > 65535 )); then
  echo "端口号必须在 1-65535 之间" >&2
  exit 1
fi

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="${TMPDIR:-/tmp}/starwatch-$UID"
mkdir -p -m 700 "$RUNTIME_DIR"
PID_FILE="$RUNTIME_DIR/$PORT.pid"
LOG_FILE="$RUNTIME_DIR/$PORT.log"

command -v python3 >/dev/null 2>&1 || { echo "未找到 python3，请先安装" >&2; exit 1; }

[[ -r "$DIR/design/风起地.html" ]] || { echo "找不到design/风起地.html，请运行 node build.cjs" >&2; exit 1; }

port_open() {
  python3 -c "import socket,sys; s=socket.socket(); sys.exit(0 if s.connect_ex(('127.0.0.1', int(sys.argv[1])))==0 else 1)" "$PORT"
}

# 每次请求都从磁盘读取页面，重复部署同一路径时可直接复用服务。
if [[ -f "$PID_FILE" ]]; then
  previous_pid=$(cat "$PID_FILE")
  if [[ "$previous_pid" =~ ^[1-9][0-9]*$ ]] && port_open; then
    command_line=$(ps -ww -p "$previous_pid" -o args= 2>/dev/null || true)
    if [[ "$command_line" == *"GameHandler"*"$PORT $DIR/design/风起地.html" ]]; then
      echo "已更新页面，服务正在运行 http://<服务器IP>:$PORT/"
      echo "停止命令  kill $previous_pid"
      exit 0
    fi
  fi
fi

if port_open; then
  echo "端口 $PORT 已被占用，请换一个端口" >&2
  exit 1
fi

nohup python3 -c '
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import sys

page = Path(sys.argv[2])

class GameHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        if urlsplit(self.path).path not in ("/", "/index.html"):
            self.send_error(404)
            return None
        return super().send_head()

    def translate_path(self, path):
        return str(page)

with ThreadingHTTPServer(("0.0.0.0", int(sys.argv[1])), GameHandler) as server:
    server.serve_forever()
' "$PORT" "$DIR/design/风起地.html" >"$LOG_FILE" 2>&1 </dev/null &
PID=$!

sleep 1
if ! kill -0 "$PID" 2>/dev/null; then
  echo "启动失败，日志如下：" >&2
  cat "$LOG_FILE" >&2
  exit 1
fi
if ! port_open; then
  echo "启动后端口 $PORT 未就绪，请查看日志: $LOG_FILE" >&2
  exit 1
fi

echo "$PID" > "$PID_FILE"
echo "部署完成"
echo "  PID : $PID"
echo "  访问: http://<服务器IP>:$PORT/"
echo "  日志: $LOG_FILE"
echo "  停止: kill $PID"
