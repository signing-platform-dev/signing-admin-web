#!/usr/bin/env bash
set -euo pipefail

deploy_root="${1:?deploy root is required}"
release_sha="${2:?release SHA is required}"
archive="${3:?release archive is required}"
site_url="${4:?site health URL is required}"
backend_health_url="${5:?backend health URL is required}"

if [[ ! "$release_sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Release SHA must be a full 40-character lowercase Git SHA."
  exit 1
fi

if [[ ! -f "$archive" ]]; then
  echo "Release archive not found: $archive"
  exit 1
fi

releases_dir="$deploy_root/releases"
release_dir="$releases_dir/$release_sha"
temp_dir="$releases_dir/.${release_sha}.tmp-$$"
current_link="$deploy_root/current"
next_link="$deploy_root/.current-next"

mkdir -p "$releases_dir"
rm -rf "$temp_dir"
mkdir -p "$temp_dir"
trap 'rm -rf "$temp_dir"' EXIT

tar -xzf "$archive" -C "$temp_dir"
test -f "$temp_dir/index.html"

if grep -RqsE 'http://localhost:5054|https://signplatform\.duckdns\.org' "$temp_dir"; then
  echo "Release contains an absolute backend URL; refusing staging deployment."
  exit 1
fi

if [[ ! -d "$release_dir" ]]; then
  mv "$temp_dir" "$release_dir"
  trap - EXIT
else
  echo "Release $release_sha already exists; reusing the immutable staged files."
fi

previous_release=""
if [[ -L "$current_link" ]]; then
  previous_release="$(readlink -f "$current_link")"
elif [[ -e "$current_link" ]]; then
  echo "$current_link exists but is not a symlink; refusing to replace it."
  exit 1
fi

ln -sfn "$release_dir" "$next_link"
mv -Tf "$next_link" "$current_link"

rollback() {
  echo "Staging smoke test failed; rolling back the admin portal symlink."
  if [[ -n "$previous_release" && -d "$previous_release" ]]; then
    ln -sfn "$previous_release" "$next_link"
    mv -Tf "$next_link" "$current_link"
  else
    rm -f "$current_link"
  fi
}

if ! curl --fail --silent --show-error --retry 12 --retry-delay 2 --retry-all-errors "$site_url" | grep -q 'id="root"'; then
  rollback
  exit 1
fi

if ! curl --fail --silent --show-error --retry 12 --retry-delay 2 --retry-all-errors "$backend_health_url" | grep -q '"status":"healthy"'; then
  rollback
  exit 1
fi

printf '%s\n' "$release_dir" > "$deploy_root/.last-successful-release"
printf '%s\n' "$previous_release" > "$deploy_root/.previous-release"
echo "Admin web staging release $release_sha is healthy."
