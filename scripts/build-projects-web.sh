#!/usr/bin/env bash
# Builds the Harleys Projects Flutter app for the browser into public/projects/ (served at /projects).
# Its Odoo calls go to this site's /pm/..., which next.config.ts forwards to PM_ODOO_URL, so the
# browser only talks to this site: the Odoo session cookie is first-party and there is no CORS.
#
# Usage: scripts/build-projects-web.sh [harleys_projects_app checkout]
set -euo pipefail
cd "$(dirname "$0")/.."
src="$(cd "${1:-$HOME/Downloads/Odoo_Harleys/harleys_projects_app}" && pwd)"

(cd "$src" && flutter build web --release --base-href /projects/ --no-wasm-dry-run)

rm -rf public/projects
cp -r "$src/build/web" public/projects
# The engine loads from Google's CDN (gstatic.com), so the local copies are never fetched.
rm -rf public/projects/canvaskit
echo "public/projects: $(du -sh public/projects | cut -f1), version $(grep -o '"version":"[^"]*"' public/projects/version.json)"
