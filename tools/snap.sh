#!/bin/sh
# Render an SVG to PNG with headless Chrome: tools/snap.sh works/011-x/art.svg out.png
set -e
svg=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1200,800 --screenshot="$2" "file://$svg" >/dev/null 2>&1
echo "$2"
