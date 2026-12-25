#!/usr/bin/env bash
# Go back to the tag that ran before the last deploy, or to the tag given.
# Usage: IMAGE_PREFIX=ghcr.io/<owner>/ ./rollback.sh [image-tag]
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
tag="${1:-$(cat "$here/../../.last_deploy_tag" 2>/dev/null || true)}"
if [[ -z "$tag" ]]; then
  echo "No earlier deploy recorded. Usage: $0 <image-tag>" >&2
  exit 1
fi
exec bash "$here/deploy.sh" "$tag"
