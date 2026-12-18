#!/bin/sh
# Builds _testi.html: the game with the detector tests loaded. Open it in a browser and run
#   heittoTesti()
# or open _testi.html?auto to run them at once (the report shows at the bottom of the page and in the console).
set -e
cd "$(dirname "$0")/.."
sh build.sh
{
  cat index.html
  echo '<script>'
  cat tools/testi.js
  echo '</script>'
} > _testi.html
echo "_testi.html valmis"
