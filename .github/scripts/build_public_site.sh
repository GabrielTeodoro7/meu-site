#!/usr/bin/env bash
set -euo pipefail

# Run from the repository root. New public root assets must be listed here.
site_dir=${1:-_site}
mkdir -p "$site_dir"
cp \
  index.html pro.html posts.json creator.json favicon.svg robots.txt sitemap.xml .nojekyll \
  arcade-memory.css cinematic.css creator-map.css creator.css desktop-motion.css \
  jarvis-dialog.css jarvis-signal.css motion.css pro-touch.css responsive.css studio.css styles.css \
  admin.js app.js arcade-memory.js arcade-reflex.js arcade.js cinematic.js \
  creator-admin.js creator-cut.js creator-cut.css creator-guide.js creator.js github-stats.js hub.js jarvis-chat.js jarvis-launch.js \
  calendar-export.js kick-player.js kick-status-display.mjs live-config-retry.js motion.js prefs-motion.js search.js theme.js \
  "$site_dir/"
# The hosted Studio prepares exports; credential controls remain in the local copy.
sed '/^<!-- studio-local-only -->$/,/^<!-- \/studio-local-only -->$/d' admin.html > "$site_dir/admin.html"
if grep -Eq 'id="(token|cfg-token|publish|cfg-save)"' "$site_dir/admin.html"; then
  echo "Public Studio must not ask for credentials" >&2
  exit 1
fi
cp -r posts "$site_dir/"
for dir in assets images media certificates; do
  if [ -d "$dir" ]; then cp -r "$dir" "$site_dir/"; fi
done
# Retired art stays in Git, not in the Pages artifact.
rm -f -- "$site_dir/assets/serra/breu.webp" \
  "$site_dir/media/th-breu-abertura.mp4" "$site_dir/media/th-breu-abertura.webm" "$site_dir/media/th-breu-abertura.vtt"
