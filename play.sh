#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
echo "Iniciando KINO VICE en http://localhost:4173/ ..."
npm run dev -- --port 4173
