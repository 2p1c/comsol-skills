#!/bin/bash
# Ensure a COMSOL mphserver is running and listening on HOST:PORT.
#
# Usage:
#   ensure-server.sh [start|status|stop]
#
# Optional env:
#   COMSOL_ROOT            COMSOL installation path (auto-detected if unset)
#   COMSOL_HOST            Server host (default: localhost)
#   COMSOL_PORT            Server port (default: 2036)
#   COMSOL_SERVER_LOGIN    -login flag value (default: never)
#   COMSOL_SERVER_TIMEOUT  Seconds to wait for server startup (default: 30)
#   COMSOL_API_RUNS        Directory for server log/pid files
set -euo pipefail

ACTION="${1:-start}"
HOST="${COMSOL_HOST:-localhost}"
PORT="${COMSOL_PORT:-2036}"
LOGIN_MODE="${COMSOL_SERVER_LOGIN:-never}"
TIMEOUT="${COMSOL_SERVER_TIMEOUT:-30}"
RUN_ROOT="${COMSOL_API_RUNS:-$(pwd)/comsol-api-runs}"
LOG_FILE="${COMSOL_SERVER_LOG:-$RUN_ROOT/mphserver-${PORT}.log}"
PID_FILE="${COMSOL_SERVER_PID:-$RUN_ROOT/mphserver-${PORT}.pid}"

detect_root() {
  if [[ -n "${COMSOL_ROOT:-}" ]]; then
    echo "$COMSOL_ROOT"
    return
  fi
  local candidate best=""
  shopt -s nullglob
  for candidate in /Applications/COMSOL*/Multiphysics /usr/local/comsol*/multiphysics "$HOME"/comsol*/multiphysics; do
    if [[ -x "$candidate/bin/comsol" ]]; then
      best="$candidate"
    fi
  done
  shopt -u nullglob
  if [[ -z "$best" ]]; then
    echo "COMSOL installation not found. Set COMSOL_ROOT." >&2
    exit 1
  fi
  echo "$best"
}

is_local_host() {
  case "$1" in
    localhost|127.0.0.1|::1) return 0 ;;
    *) return 1 ;;
  esac
}

is_listening() {
  local host="$1"
  local port="$2"
  if command -v node >/dev/null 2>&1; then
    node -e '
      const net = require("net");
      const s = net.createConnection({ host: process.argv[1], port: Number(process.argv[2]) });
      s.setTimeout(500);
      s.on("connect", () => { s.destroy(); process.exit(0); });
      s.on("timeout", () => { s.destroy(); process.exit(1); });
      s.on("error", () => process.exit(1));
    ' "$host" "$port" 2>/dev/null
    return $?
  fi
  if command -v nc >/dev/null 2>&1; then
    nc -z "$host" "$port" >/dev/null 2>&1
    return $?
  fi
  (exec 3<>"/dev/tcp/$host/$port") >/dev/null 2>&1
}

case "$ACTION" in
  status)
    if is_listening "$HOST" "$PORT"; then
      echo "mphserver listening on ${HOST}:${PORT}"
      exit 0
    fi
    echo "mphserver not listening on ${HOST}:${PORT}" >&2
    exit 1
    ;;

  stop)
    if [[ ! -f "$PID_FILE" ]]; then
      echo "no managed mphserver pid file at $PID_FILE" >&2
      exit 1
    fi
    PID="$(cat "$PID_FILE")"
    if kill -0 "$PID" 2>/dev/null; then
      kill "$PID" 2>/dev/null || true
      for _ in $(seq 1 20); do
        if ! kill -0 "$PID" 2>/dev/null; then
          break
        fi
        sleep 0.2
      done
      if kill -0 "$PID" 2>/dev/null; then
        kill -9 "$PID" 2>/dev/null || true
      fi
      echo "stopped mphserver (pid=$PID)"
    else
      echo "mphserver process $PID is not running"
    fi
    rm -f "$PID_FILE"
    exit 0
    ;;

  start)
    if is_listening "$HOST" "$PORT"; then
      echo "mphserver already listening on ${HOST}:${PORT}"
      exit 0
    fi

    if ! is_local_host "$HOST"; then
      echo "mphserver not reachable at remote host ${HOST}:${PORT}; start it on that host first." >&2
      exit 1
    fi

    COMSOL_ROOT="$(detect_root)"
    [[ -x "$COMSOL_ROOT/bin/comsol" ]] || { echo "comsol not executable under $COMSOL_ROOT" >&2; exit 1; }

    mkdir -p "$(dirname "$LOG_FILE")" "$(dirname "$PID_FILE")"
    : > "$LOG_FILE"

    SERVER_ARGS=(mphserver -port "$PORT" -multi on)
    if [[ -n "$LOGIN_MODE" ]]; then
      SERVER_ARGS+=(-login "$LOGIN_MODE")
    fi

    nohup "$COMSOL_ROOT/bin/comsol" "${SERVER_ARGS[@]}" >"$LOG_FILE" 2>&1 </dev/null &
    PID=$!
    echo "$PID" > "$PID_FILE"

    DEADLINE=$((SECONDS + TIMEOUT))
    while (( SECONDS < DEADLINE )); do
      if is_listening "$HOST" "$PORT"; then
        echo "mphserver started and listening on ${HOST}:${PORT} (pid=$PID, log=$LOG_FILE)"
        exit 0
      fi
      if ! kill -0 "$PID" 2>/dev/null; then
        rm -f "$PID_FILE"
        if grep -qi "Cannot find login information" "$LOG_FILE" 2>/dev/null; then
          echo "mphserver exited: no stored COMSOL login found." >&2
          echo "Run once interactively to save credentials: \"$COMSOL_ROOT/bin/comsol\" mphserver -port $PORT -multi on" >&2
        else
          echo "mphserver exited before listening on ${HOST}:${PORT}; see $LOG_FILE" >&2
        fi
        cat "$LOG_FILE" >&2 || true
        exit 1
      fi
      sleep 0.5
    done

    echo "timed out after ${TIMEOUT}s waiting for mphserver on ${HOST}:${PORT}; see $LOG_FILE" >&2
    cat "$LOG_FILE" >&2 || true
    exit 1
    ;;

  *)
    echo "usage: ensure-server.sh [start|status|stop]" >&2
    exit 1
    ;;
esac
