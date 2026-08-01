#!/usr/bin/env bash
set -euo pipefail

CONFIG_FILE="$(dirname "$0")/deploy.config"
if [[ ! -f "$CONFIG_FILE" ]]; then
  echo "ERROR: Copy deploy.config.example → deploy.config"
  exit 1
fi
source "$CONFIG_FILE"

: "${SSH_ALIAS:?}"
: "${REMOTE_BACKEND:?}"
: "${REMOTE_FRONTEND:?}"
: "${REMOTE_TODOS:?}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
BACKEND_DIR="$SCRIPT_DIR/backend"
PORTAL_DIR="$SCRIPT_DIR/portal"

echo "▶ Build frontend (base: /todos/)..."
cd "$FRONTEND_DIR"
npm install --silent
VITE_API_URL="${API_PUBLIC_URL}" npm run build

echo "▶ Deploy backend..."
rsync -az --delete -e ssh \
  --exclude='.env' --exclude='*.log' \
  "$BACKEND_DIR/" "${SSH_ALIAS}:${REMOTE_BACKEND}/"

echo "▶ Deploy portal..."
rsync -az -e ssh "$PORTAL_DIR/" "${SSH_ALIAS}:${REMOTE_FRONTEND}/"

echo "▶ Deploy todos app..."
rsync -az --delete -e ssh \
  "$FRONTEND_DIR/dist/" "${SSH_ALIAS}:${REMOTE_TODOS}/"

echo "✓ Deploy complete → ${APP_PUBLIC_URL}/todos/"
