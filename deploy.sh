#!/usr/bin/env bash
# 风起地 · 元素守卫战 一键部署（python3 内置静态服务器，免 root）
# 用法: ./deploy.sh <端口号>
set -euo pipefail

PORT="${1:-}"
if [[ -z "$PORT" || ! "$PORT" =~ ^[0-9]+$ ]]; then
  echo "用法: $0 <端口号>   例: $0 8080" >&2
  exit 1
fi
PORT=$((10#$PORT))
if (( PORT < 1 || PORT > 65535 )); then
  echo "端口号必须在 1-65535 之间" >&2
  exit 1
fi

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="/tmp/starwatch.pid"
LOG_FILE="/tmp/starwatch.log"

command -v python3 >/dev/null 2>&1 || { echo "未找到 python3，请先安装" >&2; exit 1; }

port_open() {
  python3 -c "import socket,sys; s=socket.socket(); sys.exit(0 if s.connect_ex(('127.0.0.1', int(sys.argv[1])))==0 else 1)" "$PORT"
}

# 停掉上一次部署的实例
if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
  echo "停止旧实例 (PID $(cat "$PID_FILE"))..."
  kill "$(cat "$PID_FILE")"
  sleep 1
fi

if port_open; then
  echo "端口 $PORT 已被占用，请换一个端口" >&2
  exit 1
fi

nohup python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIR" >"$LOG_FILE" 2>&1 &
PID=$!
echo "$PID" > "$PID_FILE"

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

echo "部署完成"
echo "  PID : $PID"
echo "  访问: http://<服务器IP>:$PORT/"
echo "  日志: $LOG_FILE"
echo "  停止: kill \$(cat $PID_FILE)"