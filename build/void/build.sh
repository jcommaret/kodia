#!/usr/bin/env bash
# Builds the Void app Kodia opens as its Agents window: the pinned void-app submodule, plus host.patch (what Void needs to
# run inside Kodia), built apart in .build/void so the submodule stays as upstream has it.
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
out="$root/.build/void"

git -C "$root" submodule update --init void-app
rm -rf "$out"
mkdir -p "$out"
git -C "$root/void-app" archive HEAD | tar -x -C "$out"
patch -s -p1 -d "$out" < "$root/build/void/host.patch"
cd "$out"
pnpm install --frozen-lockfile
pnpm --filter @void/desktop build
