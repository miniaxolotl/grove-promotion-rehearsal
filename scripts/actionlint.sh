#!/usr/bin/env bash
set -euo pipefail
# Match Grove's checksum-pinned Linux CI tooling; no installer or global writes.
version=1.7.12
expected=8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8
[[ $(uname -s):$(uname -m) == Linux:x86_64 ]] || exit 1
directory=$(mktemp -d)
trap 'rm -rf "$directory"' EXIT
curl --fail --location --silent --show-error --connect-timeout 5 --max-time 30 \
  "https://github.com/rhysd/actionlint/releases/download/v${version}/actionlint_${version}_linux_amd64.tar.gz" \
  --output "$directory/actionlint.tar.gz"
printf '%s  %s\n' "$expected" "$directory/actionlint.tar.gz" | sha256sum --check --status
tar -xzf "$directory/actionlint.tar.gz" -C "$directory" actionlint
node scripts/queue-lint.mjs "$directory/actionlint" "$@"
