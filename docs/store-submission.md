# Publishing to the Raycast Store

How submissions actually work, and what this repo still needs. Source of truth:
`docs/basics/publish-an-extension.md` and
`docs/basics/prepare-an-extension-for-store.md` in
[raycast/extensions](https://github.com/raycast/extensions), plus the
[Extension Guidelines](https://manual.raycast.com/extensions-guidelines).

## The flow

1. A Raycast Store submission is a **pull request to `raycast/extensions`**, not a
   package upload. The CLI copies this folder into `extensions/<manifest name>/`
   and opens the PR for you:

   ```bash
   npx @raycast/api@latest publish   # or: bunx ray publish
   ```

   It needs GitHub auth, squashes your commits into one, and can be re-run to push
   more commits to the same PR.

2. If you prefer to control the diff, fork `raycast/extensions`, copy this folder
   to `extensions/proxy-manager/` (the folder name must equal `name` in
   `package.json`), and open the PR by hand.

3. Review happens on that PR. Automated GitHub checks run the same lint and build
   you run locally. Once it merges, the extension is published to
   raycast.com/store automatically — there is no separate "release" step.

4. Subsequent updates are another `publish` run. If a maintainer or contributor
   edited the copy in `raycast/extensions`, pull those changes back first with
   `npx @raycast/api@latest pull-contributions`.

## What actually gets published

`ray publish` copies the **working folder verbatim** — no `.gitignore`, no
manifest `files` filtering. That is why the Store copy is generated, never
published from the repo root: the first submission carried this repo's tests,
docs, scripts, a stray `src/.DS_Store` and a README section about our bun
workflow into `extensions/proxy-manager/` (a Store review finding).

```bash
node scripts/make-store-copy.mjs        # → .store-copy/proxy-manager
cd .store-copy/proxy-manager
bunx ray publish
```

`make-store-copy.mjs` copies only the allowlist below, removes `.DS_Store`,
keeps the standard `build` / `dev` / `lint` / `fix-lint` scripts in
`package.json` and strips the `## Development` section from `README.md`. If you
edit the publish path, keep the script in step — a re-publish from the repo root
undoes the review fixes.

Only these belong in the Store folder:

```
package.json  package-lock.json  tsconfig.json  eslint.config.js  .prettierrc
README.md  CHANGELOG.md
assets/  metadata/  src/
```

No per-extension `LICENSE`: the Store repository's MIT license covers every
extension, and `package.json` keeps the `license` field.

## Required in the PR

| Requirement | Where | This repo |
|---|---|---|
| `author` = your **Raycast account username** | `package.json` | ✅ `chaim-chv` resolves (verified with `ray lint`), and it must stay identical to the Raycast account handle. |
| `license: "MIT"` | `package.json` | ✅ |
| Latest `@raycast/api` | `package.json` | ✅ `2.9.0` + `@raycast/utils` `2.3.3`. Verified on Raycast 1.104 as well: every command was opened with the 2.x build (see [raycast-versions.md](raycast-versions.md#why-290-still-runs-on-raycast-1--measured-not-guessed)). |
| `package-lock.json` | repo root | ✅ committed, because the Store's CI installs with npm. `bun.lock` still drives day-to-day work; regenerate the npm lock after changing dependencies with `npm install --package-lock-only`. |
| `platforms` | `package.json` | ✅ `["macOS"]` |
| 512×512 PNG icon, not the default Raycast icon | `assets/` | ✅ the ProxyManager app mark |
| `CHANGELOG.md` | repo root | ✅ |
| `README.md` when setup is needed | repo root | ✅ — users must enable Settings → Integration → Allow external control |
| 3+ screenshots, 2000×1250 PNG | `metadata/` | ✅ three: hub, App Routing, Explain Host Routing |
| No analytics, no Keychain access, no opaque binaries | — | ✅ |

## Screenshots

The three in `metadata/` are the ones that tell the story in order: what the
routing is doing, how an app is routed, and why a host is routed that way.

| File | Command | What it proves |
|---|---|---|
| `1-proxy-manager.png` | Proxy Manager | State, the frontmost app, the clipboard suggestion and the target list in one screen |
| `2-app-routing.png` | App Routing | `This App` with its effective mode, plus the rule list |
| `3-explain-host-routing.png` | Explain Host Routing | Decision, matched wildcard, app context, and the fix as the primary action |

All three are 2000×1250 PNG on the same background, taken with Raycast's
built-in **Capture Window** command (core Raycast extension). Capture Window
hides development-only elements — notably the laptop badge that `screencapture`
keeps next to the command name in the footer, which is itself a review finding.
It also produces the 2000×1250 canvas, so there is nothing to compose.

```bash
# 1. give Capture Window a hotkey (Settings → Extensions → Capture Window), e.g. ⌘⇧⌥M
# 2. open the command (the deeplink argument is URL-encoded JSON)
open 'raycast://extensions/chaim-chv/proxy-manager/explain-host?arguments=%7B%22host%22%3A%22api.whatsapp.com%22%7D'
# 3. press the hotkey, tick "Save to Metadata", capture
```

Pick the wallpaper once in Capture Window's settings and use it for all three —
the Store asks for one background across the set. Re-take all three in the same
session so the theme, sizing and window position match.

`scripts/compose-screenshot.swift` still exists for composing a raw window
capture onto the gradient canvas, but it is not part of the Store flow: a raw
`screencapture` cannot drop the development badge, and Capture Window already
does the canvas.

## Naming and copy rules that reviewers enforce

- Extension and command titles follow the Apple Style Guide; commands read
  `<verb> <noun>` (`Add Target`, `Explain Host Routing`).
- Action titles are Title Case — `ray lint` enforces this via
  `@raycast/prefer-title-case`, which is why the panel says "Turn off App
  Routing" rather than "Turn Off …".
- A submenu action ends with `…` and does not repeat its own name inside.
- No custom navigation stack, no separate "configure the extension" command, no
  external analytics, no localisation layer, US English.

## What is already correct here

- `ray lint` passes end to end (manifest, icon, ESLint, Prettier, author handle).
- `bun run build` produces the distribution build the review asks for.
- Preferences are optional with working defaults, so there is no setup wall.
- The Store's "About This Extension" panel reads this repo's `README.md`, which
  explains the one-time external-control switch.

## Before you submit

```bash
bun run lint:code && bun run typecheck && bun test && bun run build
ray lint                      # passes once the author handle resolves
bunx ray publish
```
