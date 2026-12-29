#!/usr/bin/env bash
# Publish the committed guide to its GitHub Pages project site.
set -euo pipefail
cd -- "$(dirname -- "$0")"
repo=virtualguy1/azure-web-notes
api="repos/$repo/pages"
settings="https://github.com/$repo/settings/pages"
if [[ "$(git remote get-url --push origin)" != "git@github.com:$repo.git" || "$(git branch --show-current)" != main ]]; then
  echo 'Expected the azure-web-notes SSH remote and main branch.' >&2
  exit 1
fi
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo 'Review and commit tracked changes before publishing.' >&2
  exit 1
fi
git push -u origin main

manual_pages() {
  printf 'The push succeeded. Open %s and select Deploy from a branch, main, / (root), then Save.\n' "$settings" >&2
  exit 1
}
command -v gh >/dev/null || manual_pages
enabled=$(gh api "repos/$repo" --jq '.has_pages') || manual_pages
if [[ "$enabled" == false ]]; then
  printf '%s' '{"source":{"branch":"main","path":"/"}}' | gh api --method POST "$api" --input - --silent || manual_pages
elif [[ "$enabled" == true ]]; then
  source=$(gh api "$api" --jq '[.build_type,.source.branch,.source.path] | join(" ")') || manual_pages
  if [[ "$source" != "legacy main /" ]]; then
    echo "Existing Pages configuration was left unchanged. Check $settings" >&2
    exit 1
  fi
else
  manual_pages
fi
url=$(gh api "$api" --jq '.html_url') || manual_pages
printf 'GitHub Pages is configured at %s\n' "$url"
for attempt in {1..30}; do
  if curl --proto '=https' -fsSL --max-time 8 "$url" 2>/dev/null | cmp -s index.html -; then
    printf 'Verified the published guide at %s\n' "$url"
    exit 0
  fi
  sleep 10
done
printf 'The published file could not be verified yet. Check https://github.com/%s/actions\n' "$repo" >&2
exit 1
