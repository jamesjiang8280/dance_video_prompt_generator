#!/bin/bash
# 热舞提示词工坊 · macOS 一键启动脚本
# 双击运行即可；关闭弹出的终端窗口即停止本地服务。
# 固定使用 16678 端口；若该端口已被占用，脚本会自动关闭占用进程后继续启动。

set -euo pipefail

cd "$(dirname "$0")"

PORT=16678

# 没有 python3 时，退化为直接用默认浏览器打开静态页面（此时无法使用项目管理）。
if ! command -v python3 >/dev/null 2>&1; then
  echo "未检测到 python3，将直接用默认浏览器打开 index.html。"
  echo "注意：新建/打开/删除/保存项目需要本地服务，请安装 python3 后重新运行本脚本。"
  open "index.html"
  exit 0
fi

# 端口占用检测：端口固定，不允许自动顺延。若被占用，先关闭占用进程再启动。
OCCUPYING_PIDS="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
if [[ -n "$OCCUPYING_PIDS" ]]; then
  echo "检测到端口 ${PORT} 已被占用，正在关闭占用进程..."
  lsof -nP -iTCP:"$PORT" -sTCP:LISTEN || true

  while IFS= read -r pid; do
    [[ -n "$pid" ]] || continue
    kill "$pid" 2>/dev/null || true
  done <<< "$OCCUPYING_PIDS"

  for _ in $(seq 1 20); do
    OCCUPYING_PIDS="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
    if [[ -z "$OCCUPYING_PIDS" ]]; then
      break
    fi
    sleep 0.2
  done

  if [[ -n "$OCCUPYING_PIDS" ]]; then
    echo "占用进程未响应，正在强制关闭..." >&2
    while IFS= read -r pid; do
      [[ -n "$pid" ]] || continue
      kill -9 "$pid" 2>/dev/null || true
    done <<< "$OCCUPYING_PIDS"
    sleep 0.5
    OCCUPYING_PIDS="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
  fi

  if [[ -n "$OCCUPYING_PIDS" ]]; then
    echo "错误：无法关闭占用 ${PORT} 端口的进程，请手动处理后重试。" >&2
    lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >&2 || true
    exit 1
  fi
  echo "占用进程已关闭，继续启动服务。"
fi

URL="http://127.0.0.1:${PORT}/index.html"
echo "本地服务已启动：${URL}"
echo "在浏览器中打开该地址；关闭此终端窗口即可停止服务。"

SERVER_PID=""
cleanup() {
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

python3 server.py "$PORT" >/dev/null 2>&1 &
SERVER_PID=$!

# 等待服务就绪，再打开浏览器。
for _ in $(seq 1 25); do
  if curl -fsS "http://127.0.0.1:${PORT}/index.html" -o /dev/null 2>/dev/null; then
    break
  fi
  sleep 0.2
done

# NO_BROWSER=1 时只启动服务，不打开浏览器（便于脚本化测试）。
if [[ "${NO_BROWSER:-0}" != "1" ]]; then
  open "$URL"
fi

wait "$SERVER_PID"
