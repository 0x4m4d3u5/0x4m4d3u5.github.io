#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 || ! -d "$1" ]]; then
  echo "Usage: bash scripts/fetch-lattice-release.sh EXISTING_DIRECTORY" >&2
  exit 2
fi

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
destination=$(cd -- "$1" && pwd)
read -r version digest extra < "$root/lattice-release.txt"
if [[ ! "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[A-Za-z0-9.-]+)?$ ||
      ! "$digest" =~ ^[0-9a-f]{64}$ || -n "$extra" ]]; then
  echo "Expected a release version and SHA-256 in lattice-release.txt" >&2
  exit 2
fi

name="lattice-$version"
if [[ -e "$destination/$name" || -L "$destination/$name" ]]; then
  echo "Release directory already exists: $destination/$name" >&2
  exit 2
fi

scratch=$(mktemp -d "$destination/.lattice-download.XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
archive="$name.tar.gz"
curl --fail --silent --show-error --location --retry 3 \
  --proto '=https' --proto-redir '=https' \
  --output "$scratch/$archive" \
  "https://github.com/omniwaifu/lattice/releases/download/$version/$archive"
(
  cd -- "$scratch"
  if command -v sha256sum >/dev/null; then
    printf '%s  %s\n' "$digest" "$archive" | sha256sum --check --strict
  else
    printf '%s  %s\n' "$digest" "$archive" | shasum -a 256 --check
  fi
) >&2
tar -xzf "$scratch/$archive" -C "$scratch"
[[ -f "$scratch/$name/lattice.mjs" && -x "$scratch/$name/lattice-linux-x64" &&
   -f "$scratch/$name/search/map.html" ]] || {
  echo "Pinned Lattice archive is missing required files" >&2
  exit 1
}
mv -- "$scratch/$name" "$destination/"
printf '%s\n' "$destination/$name"
