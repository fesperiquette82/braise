#!/bin/sh
# Regénère vendor/anthropic-sdk.mjs : le SDK officiel Anthropic en un seul module ES pour le navigateur.
# Usage : sh tools/build-anthropic-sdk.sh [version]
set -e
dir=$(mktemp -d)
cd "$dir"
npm init -y >/dev/null
npm i -q "@anthropic-ai/sdk@${1:-latest}" esbuild
echo 'export { default } from "@anthropic-ai/sdk";' > entry.mjs
npx esbuild entry.mjs --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=out.mjs
cd - >/dev/null
cp "$dir/out.mjs" vendor/anthropic-sdk.mjs
node -e "console.log('SDK', require('$dir/node_modules/@anthropic-ai/sdk/package.json').version)"
