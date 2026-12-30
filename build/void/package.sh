#!/usr/bin/env bash
# Puts Void into a packaged Kodia: package.sh <the app's resources/app folder>. Builds it (build.sh), then copies it there
# as a checkout is laid out (void/apps/desktop, void/packages/cow-worktree), with its production dependencies only.
# Before the app is signed: what's added has programs to sign.
set -euo pipefail
[[ $# -eq 1 && -d "$1" ]] || { echo "usage: $0 <resources/app folder>" >&2; exit 1; }
app="$(cd "$1" && pwd)"
root="$(cd "$(dirname "$0")/../.." && pwd)"
src="$root/.build/void"
dest="$app/void"

"$root/build/void/build.sh"

rm -rf "$dest"
mkdir -p "$dest/apps" "$dest/packages/cow-worktree"
cp "$src/packages/cow-worktree/cow_worktree.py" "$dest/packages/cow-worktree/"
# hoisted: real folders, no links into a store, for the app's signing and zip
(cd "$src" && pnpm --config.node-linker=hoisted --filter @void/desktop deploy --prod "$dest/apps/desktop")
rm -rf "$dest/apps/desktop/dist"
cp -R "$src/apps/desktop/dist" "$dest/apps/desktop/dist"
(cd "$dest/apps/desktop" && rm -rf src e2e build scripts release claude-code codex native)
# The Claude Code and Codex that come with their SDKs (hundreds of MB): Void uses the ones installed on the computer.
rm -rf "$dest"/apps/desktop/node_modules/@anthropic-ai/claude-agent-sdk-* "$dest"/apps/desktop/node_modules/@openai/codex-*
rm -rf "$dest/apps/desktop/node_modules/.bin" "$dest/apps/desktop/node_modules/.pnpm"
find "$dest/apps/desktop/node_modules/node-pty/prebuilds" -name spawn-helper -exec chmod +x {} + 2>/dev/null || true
du -sh "$dest"
