#!/usr/bin/env bash

set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
umask 077

# Check both destinations before replacing either file.
for key_file in private.pem public.pem; do
  if [[ -d "$key_file" ]]; then
    printf 'Cannot write key: %s/%s is a directory. Move or remove it and run make keys again.\n' "$PWD" "$key_file" >&2
    exit 1
  fi
done

# Create private key
openssl genrsa -out "./private.pem" 2048

# Create corresponding public key
openssl rsa -in "./private.pem" -pubout -out "./public.pem"
