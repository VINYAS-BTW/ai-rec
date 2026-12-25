#!/usr/bin/env bash
# Deploy published images with Docker Compose. Goes back to the previous tag if a service is unhealthy.
# Usage: IMAGE_PREFIX=ghcr.io/<owner>/ ./deploy.sh <image-tag>
set -euo pipefail

TAG="${1:?Usage: IMAGE_PREFIX=ghcr.io/<owner>/ $0 <image-tag>}"
cd "$(dirname "$0")/../.."

HEALTH_URLS=(
  http://localhost:8080/
  http://localhost:8000/health
  http://localhost:3001/health
  http://localhost:5173/
)
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-120}"

log() { echo "[deploy] $(date -u +%H:%M:%S) $*"; }

start() {
  export IMAGE_TAG="$1"
  docker compose pull && docker compose up -d --no-build
}

healthy() {
  local url deadline=$((SECONDS + HEALTH_TIMEOUT))
  for url in "${HEALTH_URLS[@]}"; do
    until curl -sf "$url" >/dev/null; do
      if ((SECONDS >= deadline)); then
        log "FAIL: no healthy answer from $url"
        return 1
      fi
      sleep 3
    done
    log "OK: $url"
  done
}

current="$(cat .deploy_tag 2>/dev/null || true)"

log "Deploying $TAG (current: ${current:-none})"
if start "$TAG" && healthy; then
  if [[ -n "$current" && "$current" != "$TAG" ]]; then echo "$current" > .last_deploy_tag; fi
  echo "$TAG" > .deploy_tag
  log "Deployed $TAG"
  exit 0
fi

if [[ -n "$current" && "$current" != "$TAG" ]]; then
  log "Going back to $current"
  start "$current" && healthy || log "FAIL: $current is not healthy either"
fi
exit 1
