#!/bin/sh
# Run a free Makan Box tool locally. No account, no network call from the tool itself.
# Usage: run.sh list
#        run.sh <tool> '<json>'
set -e
if [ "$1" = "list" ]; then
  exec npx -y makanbox-mcp list
fi
if [ -z "$1" ] || [ -z "$2" ]; then
  echo "usage: run.sh list | run.sh <tool> '<json>'" >&2
  exit 2
fi
exec npx -y makanbox-mcp call "$1" "$2"
