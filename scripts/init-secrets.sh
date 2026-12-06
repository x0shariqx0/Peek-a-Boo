#!/bin/sh
# Run by the "init-secrets" service before every start (docker-compose.yml).
# Writes the stack's secrets into two named volumes, so that a plain
# `docker compose up` needs no setup step:
#
#   /run/pkb         jwt_secret, admin_password, mongo_password  (web, mongodb)
#   /run/pkb-engine  engine_token                                (web, engine)
#
# A value set in .env (JWT_SECRET, DEFAULT_ADMIN_PASSWORD,
# MONGO_INITDB_ROOT_PASSWORD, ENGINE_TOKEN) always wins and is written to the
# file. Otherwise a random value is generated once and kept across restarts.
set -eu
umask 077

rand() { head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; }

# put <file> <value from .env, may be empty> <random bytes>
put() {
  if [ -n "$2" ]; then
    printf '%s' "$2" > "$1.tmp" && mv "$1.tmp" "$1"
    return 1
  elif [ ! -s "$1" ]; then
    rand "$3" > "$1.tmp" && mv "$1.tmp" "$1"
    return 0
  fi
  return 1
}

S=/run/pkb
E=/run/pkb-engine

put "$S/jwt_secret" "${JWT_SECRET:-}" 48 || true
put "$S/mongo_password" "${MONGO_INITDB_ROOT_PASSWORD:-}" 24 || true
if put "$S/admin_password" "${DEFAULT_ADMIN_PASSWORD:-}" 12; then
  echo "First sign-in: ${DEFAULT_ADMIN_EMAIL:-admin@peekaboo.local} / $(cat "$S/admin_password")"
  echo "(change the password in Settings after signing in)"
fi
put "$E/engine_token" "${ENGINE_TOKEN:-}" 32 || true

# The web server runs as uid 1000. MongoDB's entrypoint reads its password as
# the mongodb user (uid/gid 999), so that file is also group-readable by 999.
chmod 0400 "$S"/jwt_secret "$S"/admin_password
chown 1000:1000 "$S"/jwt_secret "$S"/admin_password
chmod 0440 "$S"/mongo_password
chown 1000:999 "$S"/mongo_password
# The engine (uid 10001) and the web server (uid 1000) both read the token.
chmod 0444 "$E/engine_token"
echo "secrets ready"
