#!/usr/bin/env bash
set -euo pipefail
cd /workspaces/ngo-platform
umask 077
mkdir -p .devcontainer-private .data media
if [ ! -f .env ]; then
  secret="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
  if [ -n "${CODESPACE_NAME:-}" ]; then
    origin="https://${CODESPACE_NAME}-3000.app.github.dev"
  else
    origin="http://localhost:3000"
  fi
  cat > .env <<ENV
DATABASE_URL=postgresql://ngo:codespace-only-dev-password@postgres:5432/ngo_platform
PAYLOAD_SECRET=${secret}
SERVER_URL=${origin}
MEDIA_DIR=./media
ALLOW_DEMO_SEED=true
CIVICRM_ENABLED=false
ENV
fi

npm ci --no-audit --no-fund
npm run migrate
if [ ! -f .devcontainer-private/owner-access.txt ]; then
  owner_password="$(node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('hex'))")"
  printf 'Demo admin login\nEmail: owner@demo.example.test\nPassword: %s\nChange the password after login.\n' "$owner_password" > .devcontainer-private/owner-access.txt
  chmod 600 .devcontainer-private/owner-access.txt
else
  owner_password="$(sed -n 's/^Password: //p' .devcontainer-private/owner-access.txt)"
fi
BOOTSTRAP_EMAIL=owner@demo.example.test BOOTSTRAP_PASSWORD="$owner_password" npm run bootstrap
ALLOW_DEMO_SEED=true npm run seed
unset owner_password
echo 'Codespace installation ready. Open port 3000 and read .devcontainer-private/owner-access.txt inside this Codespace for the login.'
