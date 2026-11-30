# @storywright/report

## 2.0.0

### Major Changes

- [#67](https://github.com/macloud-developer/storywright/pull/67) [`de4ae46`](https://github.com/macloud-developer/storywright/commit/de4ae464c564bab86df6d18cd3c8974d8c29e385) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Wait for play functions, report failing stories as errors, and drop Node.js 20.

  **Breaking changes**

  - **Node.js `>=22` is required.** Node.js 20 reached end of life on 2026-04-30.
  - **Storybook `>=10` is required.** Storybook 8 and 9 are no longer tested. They are not blocked, but Storywright prints a warning when it detects them in a static build.
  - **Screenshots of stories with a play function can change.** Storywright now waits for Storybook to finish rendering a story, including its play function, before taking the screenshot. Previously the screenshot could be taken while the play function was still running. Re-create the baselines of affected stories with `storywright update`.
  - **Stories that fail in Storybook are reported as errors.** A story whose play function throws, that raises an unhandled error while playing, that fails to render, or that does not exist is now reported as **Error** and is not captured. Previously Storybook's error screen was captured and reported as a new story or a diff, and `storywright update` saved it as the baseline.
  - **The `storybook.compatibility` option is removed.** It never had any effect. Delete it from `storywright.config.ts`; TypeScript reports it as an unknown property.

  **Other changes**

  - Documentation: CI examples use Node.js 24 and current versions of the GitHub Actions.

## 1.10.0

### Minor Changes

- [#64](https://github.com/macloud-developer/storywright/pull/64) [`cf35e31`](https://github.com/macloud-developer/storywright/commit/cf35e310252189d52f6e0bb082c66214140a1bee) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement screenshot hooks, report capture errors separately, and support S3-compatible storage.

  - **Hooks now run.** `hooks.beforeScreenshot` / `hooks.afterScreenshot` were accepted by the config but never called. They are now executed around each screenshot. Hooks must be defined in `storywright.config.{ts,js,mjs}` (they are loaded inside Playwright workers).
  - **New `error` entry type.** A story that fails without reaching a comparison (timeout, render error, failing hook) was reported as a **New** story. It is now reported as **Error** with its message, in `summary.json` (`type: "error"`, `error`), the CLI summary, the HTML report and the GitHub PR comment. `summary.failed` still includes these stories.
  - **Exit code `2` for execution errors.** Commands that fail with an error (invalid config, Storybook build failure, unreachable baseline storage, ...) now exit with `2` as documented, instead of `1`. A run where Playwright fails although no story failed also exits with `2` instead of `0`.
  - **S3-compatible storage.** `storage.s3` accepts `endpoint`, `forcePathStyle`, `serverSideEncryption` (`"AES256"` | `"aws:kms"` | `false`) and `kmsKeyId`. Defaults are unchanged.
  - **Playwright `>=1.45` is required.** The peer dependency range now matches the `page.clock` API that Storywright already depended on; older versions failed at runtime.

## 1.9.2

### Patch Changes

- [#60](https://github.com/macloud-developer/storywright/pull/60) [`65dbde7`](https://github.com/macloud-developer/storywright/commit/65dbde73525a8bea3b08ac32b72f5766fa080ffa) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Move `svelte` and `@tanstack/virtual-core` to devDependencies. The report is shipped as a prebuilt IIFE bundle with both libraries inlined, so they are no longer installed alongside `@storywright/cli`.

## 1.9.1

### Patch Changes

- [#58](https://github.com/macloud-developer/storywright/pull/58) [`848796d`](https://github.com/macloud-developer/storywright/commit/848796d04e845de4ddd86cc7f24fc0770b637d40) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (@tanstack/virtual-core to 3.19.7)

## 1.9.0

### Minor Changes

- [#56](https://github.com/macloud-developer/storywright/pull/56) [`3aac0e9`](https://github.com/macloud-developer/storywright/commit/3aac0e9196f7a587dfef26d8f5324deff27f985f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (svelte to 5.57.2, @tanstack/virtual-core to 3.19.2)

## 1.8.0

### Patch Changes

- [`36f6558`](https://github.com/macloud-developer/storywright/commit/36f65585ceecef4655c5a7b34f4a12f8f72afec3) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (svelte to 5.56.4, @tanstack/virtual-core to 3.17.3)

## 1.7.0

### Minor Changes

- [`0de1541`](https://github.com/macloud-developer/storywright/commit/0de15413b53042aeb208049074c35ba5ca1d79c2) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat(report): add Debug panel showing summary.json data

  A "Debug" button in the report header opens a full-screen panel that
  displays the underlying summary.json in two views:

  - **Table view** (default): lists every entry with its type (colour-coded),
    story, variant, browser, and the expected / actual / diff file paths.
    Empty paths are shown as `—` for quick scanning.
  - **Raw JSON**: the complete summary.json pretty-printed.

  The panel is useful when diagnosing reporter issues such as missing
  actual images for new stories or unexpected entry types.

## 1.6.2

### Patch Changes

- [`b1ec4b9`](https://github.com/macloud-developer/storywright/commit/b1ec4b9bb15b2688efb0ad28c5f9425539793500) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix: remove diff ratio percentage display (was always 0.0%)

  The Playwright reporter hardcoded `diffRatio: 0` for every entry, so every diff was shown as `0.0%` across the HTML report (card badge, sidebar meta line), CLI reporter, and GitHub PR comment table. Remove the percentage display and the Diff column in the PR comment until we actually compute the ratio.

## 1.6.1

### Patch Changes

- [`3e1124a`](https://github.com/macloud-developer/storywright/commit/3e1124a7a348429a80b88d0aabd9420dbea1a119) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(report): prevent crash and stale content when filter drastically reduces entry count

  When switching filters (e.g. Pass → Diff) on reports where the entry counts differ significantly, the virtual scroll's cached items would reference indices beyond the new entries array. This caused `TypeError: Cannot read properties of undefined (reading 'type')` during render and left the old list visible. Template now guards with `{#if entry}`, and the sidebar resets its scroll position on entries change (matching the main card list).

## 1.5.0

### Minor Changes

- Add Slide tab for side-by-side image comparison with draggable divider, preserve image tab selection across virtual scroll, and add seed report generator for development.

## 1.4.1

### Patch Changes

- [`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - docs: add package READMEs for npm publish pages

## 1.4.0

### Minor Changes

- [`1b66943`](https://github.com/macloud-developer/storywright/commit/1b669430c9d21020c9afec15ced30c2782c5a99a) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat(report): replace custom virtual scroll with @tanstack/virtual-core
  - Migrate from hand-rolled virtual scroll to @tanstack/virtual-core for reliable scroll positioning
  - Enable dynamic height measurement so expanded diff cards are fully visible
  - Fix sidebar scroll-to-index accuracy and active item tracking
  - Remove IntersectionObserver lazy loading (redundant with virtual scroll)
  - Add dev-only Vite plugin to serve placeholder images for /assets/\* requests

## 1.2.1

### Patch Changes

- [`b362d44`](https://github.com/macloud-developer/storywright/commit/b362d44b8f155ea5f73813b9117c1757c00d3357) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix virtual scroll overscan direction and add sidebar virtualization
  - Fix overscan to apply more buffer in the scroll direction, preventing blank areas when scrolling down
  - Add virtual scroll to Sidebar for large entry lists, reducing DOM nodes from N to ~50
  - Adjust card list padding for consistent spacing

## 1.2.0

### Minor Changes

- [#36](https://github.com/macloud-developer/storywright/pull/36) [`5314888`](https://github.com/macloud-developer/storywright/commit/5314888c5308314e39f0a6bf250c74ada46ca1e0) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Migrate toolchain to Vite+ (vite-plus), replacing Vite 6 + Vitest 3 + Biome with a unified toolchain. Upgrade to Vite 8, Vitest 4.1, and @sveltejs/vite-plugin-svelte v7. Rewrite imports from vite/vitest to vite-plus. Replace Biome with oxlint/oxfmt via vp check.

## 1.1.1

### Patch Changes

- [`13795f1`](https://github.com/macloud-developer/storywright/commit/13795f1cfd95b538adc954353bba6e88fe7a2ca5) Thanks [@kubotak-is](https://github.com/kubotak-is)! - 仮想スクロールの導入により大量の差分エントリ描画時の DOM 負荷を軽減。GitHub 風のフィルタードロップダウン（Type/Browser）を追加し、サイドバーにツールチップ表示・アイコンカラーを適用。スクロール方向に応じた非対称 overscan で上方向スクロール時の表示切れを防止。ImageTabs の二重スクロール問題を修正。

## 1.0.0

### Major Changes

- [`1d6828a`](https://github.com/macloud-developer/storywright/commit/1d6828a6d6044eee4ebf2354199a2ec45e3a2757) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add SVG logo branding and embed favicon in HTML report

## 0.5.9

### Patch Changes

- [`46475bb`](https://github.com/macloud-developer/storywright/commit/46475bba85e209f901d65f1cacdf9e208d878cd7) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Show all test results (including Pass) in the HTML report
  - Rename `FailureEntry` to `TestEntry` with new `'pass'` type
  - Rename `failures` to `entries` across CLI and report packages
  - Add Pass filter button in report sidebar
  - Pass entries show green checkCircle icon and PASS badge, no image tabs

## 0.5.0

### Minor Changes

- [`98e1df2`](https://github.com/macloud-developer/storywright/commit/98e1df2ac72be0d5b0f39939c351b4f991f6e203) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add lazy loading and image preload to report, fix CLI version injection
  - DiffCard に IntersectionObserver を導入し、ビューポート付近に入るまで画像を読み込まないようにした
  - ImageTabs で全タブの画像を非表示 img で同時にプリロードし、タブ切り替えを瞬時にした
  - CLI のバージョンを package.json からビルド時に自動注入するようにした

## 0.4.1

### Patch Changes

- [`b7f9450`](https://github.com/macloud-developer/storywright/commit/b7f9450cb8bbff1357e02de679a19bde1165d322) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix report crash when retries produce duplicate failure entries
  - Reporter now keeps only the final retry result per test (Map instead of array)
  - DiffCardList uses unique keys to prevent Svelte duplicate key errors
