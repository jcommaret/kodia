# Void in Kodia

Void (MIT, https://github.com/voideditor/void) is a dependency: the `void-app` submodule, pinned to a commit. Its sources are
not edited here. What it needs to run inside Kodia is in `host.patch`.

    build/void/build.sh    # needs pnpm; writes .build/void

Kodia then opens it from "Chat: Open Agents Window". Without the build, that command opens Kodia's own Agents window.
`KODIA_VOID_APP=<folder of a built apps/desktop>` loads another build.

To move to a newer Void: check out the commit in `void-app`, redo `host.patch` where it no longer applies, build, try.

`build/void/package.sh <resources/app>` puts it into a packaged Kodia, before signing (kodia-builder calls it on macOS;
not yet on Windows and Linux). The Claude Code and Codex bundled with Void are left out: it uses the installed ones.
