#!/usr/bin/env bash
set -euo pipefail

staging_root="${1:?staging root is required}"
production_root="${2:?production root is required}"
release_sha="${3:?release SHA is required}"
site_host="${4:?production site host is required}"
backend_health_url="${5:?backend health URL is required}"

if [[ ! "$release_sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Release SHA must be a full 40-character lowercase Git SHA."
  exit 1
fi

staged_release="$staging_root/releases/$release_sha"
if [[ ! -f "$staged_release/index.html" ]]; then
  echo "Staged release $release_sha does not exist or is incomplete."
  exit 1
fi

if grep -RqsE 'http://localhost:5054|https://signplatform\.duckdns\.org' "$staged_release"; then
  echo "Staged release contains an absolute backend URL; refusing production promotion."
  exit 1
fi

releases_dir="$production_root/releases"
production_release="$releases_dir/$release_sha"
temp_dir="$releases_dir/.${release_sha}.tmp-$$"
live_path="$production_root/dist"
next_link="$production_root/.dist-next"

mkdir -p "$releases_dir"

if [[ ! -d "$production_release" ]]; then
  rm -rf "$temp_dir"
  mkdir -p "$temp_dir"
  trap 'rm -rf "$temp_dir"' EXIT
  cp -a "$staged_release/." "$temp_dir/"
  test -f "$temp_dir/index.html"
  mv "$temp_dir" "$production_release"
  trap - EXIT
fi

previous_release=""
if [[ -L "$live_path" ]]; then
  previous_release="$(readlink -f "$live_path")"
elif [[ -d "$live_path" ]]; then
  previous_release="$releases_dir/pre-stage0-$(date -u +%Y%m%dT%H%M%SZ)"
  mv "$live_path" "$previous_release"
elif [[ -e "$live_path" ]]; then
  echo "$live_path exists but is neither a directory nor a symlink; refusing deployment."
  exit 1
fi

ln -sfn "$production_release" "$next_link"
mv -Tf "$next_link" "$live_path"

rollback() {
  echo "Production smoke test failed; rolling back the admin portal symlink."
  if [[ -n "$previous_release" && -d "$previous_release" ]]; then
    ln -sfn "$previous_release" "$next_link"
    mv -Tf "$next_link" "$live_path"
  else
    rm -f "$live_path"
  fi
}

if ! curl --fail --silent --show-error --retry 12 --retry-delay 2 --retry-all-errors \
  --resolve "$site_host:443:127.0.0.1" "https://$site_host/" | grep -q 'id="root"'; then
  rollback
  exit 1
fi

if ! curl --fail --silent --show-error --retry 12 --retry-delay 2 --retry-all-errors "$backend_health_url" | grep -q '"status":"healthy"'; then
  rollback
  exit 1
fi

printf '%s\n' "$production_release" > "$production_root/.last-successful-release"
printf '%s\n' "$previous_release" > "$production_root/.previous-release"
echo "Admin web production release $release_sha is healthy."
