#!/usr/bin/env bash
# One-command deploy to HubSpot Design Manager.
#   ./scripts/deploy.sh                 # uploads to the default HubSpot account
#   HS_DEST=meteomatics/modules ./scripts/deploy.sh
#   ./scripts/deploy.sh --account=eu1-prod
set -euo pipefail
cd "$(dirname "$0")/.."

DEST_ROOT="${HS_DEST:-meteomatics}"
MODULE="meteomatics-icp-sandbox.module"

if ! command -v hs >/dev/null 2>&1; then
  echo "HubSpot CLI not found. Install it with:  npm install -g @hubspot/cli" >&2
  exit 1
fi
if [ ! -f hubspot.config.yml ] && [ ! -f "$HOME/.hscli/config.yml" ] && [ ! -f "$HOME/hubspot.config.yml" ]; then
  echo "No HubSpot account configured. Run:  hs auth   (then re-run this script)" >&2
  exit 1
fi

node scripts/validate.mjs
echo "Uploading $MODULE → $DEST_ROOT/$MODULE"
hs upload "$MODULE" "$DEST_ROOT/$MODULE" "$@"
echo "Done. In HubSpot: Design Manager → $DEST_ROOT → $MODULE, then add it to a page via the module picker."
