#!/usr/bin/env sh
# Construit docs/palais3d.js (Three.js inclus, élagué et minifié) à partir de palais3d.js.
# Prérequis : Node 18+. Usage : sh scripts/palais3d/build.sh
set -e
cd "$(dirname "$0")"
npm install --no-audit --no-fund --silent
npx esbuild palais3d.js --bundle --minify --format=esm --target=es2020 \
  --legal-comments=none --banner:js="/* Palais 3D — Désassemblée. Three.js (MIT) © 2010-2026 three.js authors. Source : scripts/palais3d/ */" \
  --outfile=../../docs/palais3d.js
