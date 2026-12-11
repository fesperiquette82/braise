#!/bin/sh
# Regénère les SDK officiels d'IA en un seul module ES chacun, pour le navigateur :
#   vendor/anthropic-sdk.mjs (Claude) et vendor/google-genai.mjs (Gemini).
# Usage : sh tools/build-ai-sdks.sh
set -e
dir=$(mktemp -d)
here=$(pwd)
cd "$dir"
npm init -y >/dev/null
npm i -q @anthropic-ai/sdk @google/genai esbuild
echo 'export { default } from "@anthropic-ai/sdk";' > a.mjs
echo 'export { GoogleGenAI, ApiError } from "@google/genai/web";' > g.mjs
npx esbuild a.mjs --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile="$here/vendor/anthropic-sdk.mjs"
npx esbuild g.mjs --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile="$here/vendor/google-genai.mjs"
