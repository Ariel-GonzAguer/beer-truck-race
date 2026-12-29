#!/usr/bin/env bash
set -euo pipefail

# Deploy productivo de beer-truck-race a Netlify.
# Requiere en .env (o .env.local):
#   NETLIFY_SITE_ID=<site id de Netlify>
#   VITE_POCKETBASE_URL=<url de la instancia PocketBase>

for envfile in .env .env.local; do
  if [ -f "$envfile" ]; then
    echo "Cargando variables de entorno desde $envfile"
    set -o allexport
    # shellcheck disable=SC1091
    source <(tr -d '\r' < "$envfile")
    set +o allexport
  fi
done

# Validaciones basicas
if ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: pnpm no esta instalado." >&2
  exit 1
fi
if ! command -v netlify >/dev/null 2>&1; then
  echo "Error: Netlify CLI (netlify) no esta instalado." >&2
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js no esta instalado." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
case "$NODE_MAJOR" in
  22|24|26) ;;
  *)
    echo "Error: este proyecto requiere Node 22.15+, 24 o 26 (version actual: $(node --version))." >&2
    exit 1
    ;;
esac

if [ -z "${NETLIFY_SITE_ID:-}" ]; then
  echo "Error: NETLIFY_SITE_ID no esta definido (revisar .env)." >&2
  exit 1
fi

if [ -z "${VITE_POCKETBASE_URL:-}" ]; then
  echo "Error: VITE_POCKETBASE_URL no esta definido (revisar .env)." >&2
  exit 1
fi

# Auditoria de dependencias (informativa, no bloquea)
echo "== pnpm audit =="
pnpm audit || true

# Calidad: tests, lint, formato, tipos
echo "== pnpm test =="
pnpm test
echo "== pnpm lint =="
pnpm lint
echo "== pnpm format:check =="
pnpm format:check
echo "== pnpm typecheck =="
pnpm typecheck

# Build productivo para Netlify
echo "== NETLIFY=1 pnpm build =="
NETLIFY=1 pnpm build

# Deploy
echo "== netlify deploy --prod =="
netlify deploy --prod --site "$NETLIFY_SITE_ID"
