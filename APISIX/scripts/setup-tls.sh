#!/usr/bin/env bash

set -euo pipefail

ENV_FILE=".env"

# -------------------------------------------------------
# Load environment variables
# -------------------------------------------------------
echo "Loading configuration from ${ENV_FILE}"

if [[ ! -f "$ENV_FILE" ]]; then
    echo "ERROR: ${ENV_FILE} not found" >&2
    exit 1
fi

set -a
source "./$ENV_FILE"
set +a

: "${ADMIN_KEY:?ERROR: ADMIN_KEY is not set}"
: "${APISIX_ADMIN_URL:=http://127.0.0.1:9180/apisix/admin}"
: "${TLS_SNI:=localhost}"

echo "Configuration loaded successfully."

# -------------------------------------------------------
# Register the TLS certificate in APISIX
# -------------------------------------------------------
CERT_FILE="./tls/server.crt"
KEY_FILE="./tls/server.key"

for file in "$CERT_FILE" "$KEY_FILE"; do
    if [[ ! -f "$file" || ! -r "$file" || ! -s "$file" ]]; then
        echo "ERROR: $file is missing, unreadable, or empty" >&2
        exit 1
    fi
done

echo "Registering APISIX TLS certificate for ${TLS_SNI}..."

if jq -n --rawfile cert "$CERT_FILE" --rawfile key "$KEY_FILE" \
    --arg sni "$TLS_SNI" '{cert: $cert, key: $key, snis: [$sni]}' |
    curl --fail --silent --show-error --output /dev/null \
        -X PUT "${APISIX_ADMIN_URL%/}/ssls/server-tls" \
        -H "X-API-KEY: ${ADMIN_KEY}" \
        -H 'Content-Type: application/json' \
        --data-binary @-
then
    echo "APISIX TLS certificate registered successfully."
else
    echo "ERROR: Failed to register APISIX TLS certificate." >&2
    exit 1
fi
