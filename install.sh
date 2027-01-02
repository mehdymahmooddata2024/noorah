#!/bin/bash
# Runs on the hosting, from the "live" branch copy in ~/noorah-live (cPanel cron job).
# Copies a new version into the app and restarts it. Never touches .env or the database.
set -euo pipefail

SRC="$HOME/noorah-live"
APP="$HOME/noorah-app"
VENV="$HOME/nodevenv/noorah-app/22"
DONE="$HOME/.noorah-deployed"
DEPS="$HOME/.noorah-packages"

NEW=$(git -C "$SRC" rev-parse HEAD)
if [ "$NEW" = "$(cat "$DONE" 2>/dev/null || true)" ]; then exit 0; fi

# Stop before changing anything if the copy is incomplete.
for f in src/index.js public/index.html package.json package-lock.json; do
  [ -s "$SRC/$f" ] || { echo "$(date) missing $f, not deployed"; exit 1; }
done

cp -rf "$SRC/src" "$SRC/sql" "$SRC/package.json" "$SRC/package-lock.json" "$APP/"
mkdir -p "$APP/public" "$APP/tmp"
cp -rf "$SRC/public/." "$APP/public/"

# Install packages only when they changed. Recorded after success, so a failure is retried.
if ! cmp -s "$SRC/package-lock.json" "$DEPS"; then
  set +u; source "$VENV/bin/activate"; set -u
  (cd "$APP" && npm install --omit=dev --no-audit --no-fund)
  cp -f "$SRC/package-lock.json" "$DEPS"
fi

touch "$APP/tmp/restart.txt"
echo "$NEW" > "$DONE"
echo "$(date) deployed $NEW"
