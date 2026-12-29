#!/usr/bin/env bash
set -euo pipefail

archive=terraform_1.14.9_linux_amd64.zip
release_url=https://releases.hashicorp.com/terraform/1.14.9
: "${TOOL_DIR:?Set TOOL_DIR to an absolute, job-local directory}"

umask 077
download_dir=$(mktemp -d)
trap 'rm -rf -- "$download_dir"' EXIT
mkdir -p "$TOOL_DIR"
cd "$download_dir"
curl --fail --silent --show-error --location --retry 3 --output "$archive" "$release_url/$archive"
printf '%s  %s\n' 2e5cffc20a0b48a67a76268723bd5a10b8666f69b2aa4f04906e206726bedd63 "$archive" | sha256sum --check --strict
unzip -p "$archive" terraform > "$TOOL_DIR/terraform"
chmod 700 "$TOOL_DIR/terraform"
"$TOOL_DIR/terraform" version
printf '##vso[task.prependpath]%s\n' "$TOOL_DIR"
