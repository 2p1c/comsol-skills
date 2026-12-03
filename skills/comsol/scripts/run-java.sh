#!/bin/bash
# Compile a package-free Java file with COMSOL's bundled compiler and run it
# against a COMSOL Multiphysics server (auto-starting mphserver if not listening).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

usage() {
  echo "usage: run-java.sh <File.java>" >&2
  echo "optional env: COMSOL_ROOT COMSOL_HOST COMSOL_PORT COMSOL_USER COMSOL_PASSWORD COMSOL_API_RUNS COMSOL_AUTO_START_SERVER COMSOL_SKILL_NO_UPDATE_CHECK" >&2
  exit 1
}

[[ $# -eq 1 ]] || usage
[[ -f "$1" ]] || { echo "not a file: $1" >&2; exit 1; }

SRC="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
CLASS="$(basename "$SRC" .java)"
[[ "$CLASS" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || { echo "class name must be a Java identifier: $CLASS" >&2; exit 1; }
grep -Eq "(^|[^A-Za-z0-9_])public[[:space:]]+class[[:space:]]+${CLASS}([^A-Za-z0-9_]|$)" "$SRC" || {
  echo "public class ${CLASS} not found in $SRC" >&2
  exit 1
}
if grep -Eq '^[[:space:]]*package[[:space:]]+' "$SRC"; then
  echo "package declarations are not allowed" >&2
  exit 1
fi

# Notify once per 24h on stderr if a newer skill version is published.
# Never blocks offline use and never alters exit status or stdout.log.
if [[ "${COMSOL_SKILL_NO_UPDATE_CHECK:-0}" != "1" ]] \
  && command -v node >/dev/null 2>&1 \
  && [[ -f "$SCRIPT_DIR/check-update.js" ]]; then
  node "$SCRIPT_DIR/check-update.js" --cached >&2 || true
fi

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

COMSOL_ROOT="$(detect_root)"
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) ARCH=macarm64; JAVA="$COMSOL_ROOT/java/$ARCH/jre/Contents/Home/bin/java" ;;
  Darwin-x86_64) ARCH=maci64; JAVA="$COMSOL_ROOT/java/$ARCH/jre/Contents/Home/bin/java" ;;
  Linux-x86_64) ARCH=glnxa64; JAVA="$COMSOL_ROOT/java/$ARCH/jre/bin/java" ;;
  Linux-aarch64|Linux-arm64) ARCH=glnxarm64; JAVA="$COMSOL_ROOT/java/$ARCH/jre/bin/java" ;;
  *) echo "unsupported platform: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac
[[ -x "$COMSOL_ROOT/bin/comsol" ]] || { echo "comsol not executable under $COMSOL_ROOT" >&2; exit 1; }
[[ -x "$JAVA" ]] || { echo "bundled java not found: $JAVA" >&2; exit 1; }
[[ -d "$COMSOL_ROOT/apiplugins" ]] || { echo "apiplugins not found under $COMSOL_ROOT" >&2; exit 1; }

HOST="${COMSOL_HOST:-localhost}"
PORT="${COMSOL_PORT:-2036}"
RUN_ROOT="${COMSOL_API_RUNS:-$(pwd)/comsol-api-runs}"

if [[ "${COMSOL_AUTO_START_SERVER:-1}" != "0" && -f "$SCRIPT_DIR/ensure-server.sh" ]]; then
  COMSOL_ROOT="$COMSOL_ROOT" COMSOL_HOST="$HOST" COMSOL_PORT="$PORT" COMSOL_API_RUNS="$RUN_ROOT" \
    bash "$SCRIPT_DIR/ensure-server.sh" start
fi

STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="$RUN_ROOT/${STAMP}-${CLASS}"
if [[ -e "$DEST" ]]; then
  n=2
  while [[ -e "${DEST}-${n}" ]]; do
    n=$((n + 1))
  done
  DEST="${DEST}-${n}"
fi
mkdir -p "$DEST"
cp "$SRC" "$DEST/${CLASS}.java"
: > "$DEST/progress.log"

echo "run directory: $DEST"
echo "COMSOL_ROOT=$COMSOL_ROOT"
echo "server=$HOST:$PORT"

(
  cd "$DEST"
  "$COMSOL_ROOT/bin/comsol" compile "${CLASS}.java"
) > "$DEST/compile.log" 2>&1 || {
  echo "compile failed; see $DEST/compile.log" >&2
  cat "$DEST/compile.log" >&2
  exit 1
}
[[ -f "$DEST/${CLASS}.class" ]] || { echo "compile produced no ${CLASS}.class; see $DEST/compile.log" >&2; exit 1; }

ARGS=("$HOST" "$PORT" "$DEST/progress.log")
if [[ -n "${COMSOL_USER:-}" || -n "${COMSOL_PASSWORD:-}" ]]; then
  [[ -n "${COMSOL_USER:-}" && -n "${COMSOL_PASSWORD:-}" ]] || { echo "set both COMSOL_USER and COMSOL_PASSWORD" >&2; exit 1; }
  ARGS+=("$COMSOL_USER" "$COMSOL_PASSWORD")
fi

set +e
(
  cd "$DEST"
  "$JAVA" \
    -Djava.awt.headless=true \
    -Djava.library.path="$COMSOL_ROOT/lib/$ARCH" \
    -classpath "$DEST:$COMSOL_ROOT/apiplugins/*" \
    "$CLASS" \
    "${ARGS[@]}"
) 2>&1 | tee "$DEST/stdout.log"
status=${PIPESTATUS[0]}
set -e
echo "exit=$status"
echo "stdout: $DEST/stdout.log"
echo "progress: $DEST/progress.log"
exit "$status"
