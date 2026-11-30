# @storywright/cli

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

### Patch Changes

- Updated dependencies [[`de4ae46`](https://github.com/macloud-developer/storywright/commit/de4ae464c564bab86df6d18cd3c8974d8c29e385)]:
  - @storywright/report@2.0.0

## 1.10.0

### Minor Changes

- [#64](https://github.com/macloud-developer/storywright/pull/64) [`cf35e31`](https://github.com/macloud-developer/storywright/commit/cf35e310252189d52f6e0bb082c66214140a1bee) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement screenshot hooks, report capture errors separately, and support S3-compatible storage.

  - **Hooks now run.** `hooks.beforeScreenshot` / `hooks.afterScreenshot` were accepted by the config but never called. They are now executed around each screenshot. Hooks must be defined in `storywright.config.{ts,js,mjs}` (they are loaded inside Playwright workers).
  - **New `error` entry type.** A story that fails without reaching a comparison (timeout, render error, failing hook) was reported as a **New** story. It is now reported as **Error** with its message, in `summary.json` (`type: "error"`, `error`), the CLI summary, the HTML report and the GitHub PR comment. `summary.failed` still includes these stories.
  - **Exit code `2` for execution errors.** Commands that fail with an error (invalid config, Storybook build failure, unreachable baseline storage, ...) now exit with `2` as documented, instead of `1`. A run where Playwright fails although no story failed also exits with `2` instead of `0`.
  - **S3-compatible storage.** `storage.s3` accepts `endpoint`, `forcePathStyle`, `serverSideEncryption` (`"AES256"` | `"aws:kms"` | `false`) and `kmsKeyId`. Defaults are unchanged.
  - **Playwright `>=1.45` is required.** The peer dependency range now matches the `page.clock` API that Storywright already depended on; older versions failed at runtime.

### Patch Changes

- Updated dependencies [[`cf35e31`](https://github.com/macloud-developer/storywright/commit/cf35e310252189d52f6e0bb082c66214140a1bee)]:
  - @storywright/report@1.10.0

## 1.9.3

### Patch Changes

- [#62](https://github.com/macloud-developer/storywright/pull/62) [`78d3985`](https://github.com/macloud-developer/storywright/commit/78d3985f5e98a16a2a403f27d804688c7fd71a6f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix several cases where visual changes could go unnoticed or be reported incorrectly.

  - **diff-only**: renamed files are now detected. Previously a renamed component or story file matched neither its old nor its new path and its stories were skipped.
  - **diff-only**: projects located in a subdirectory of the git repository (monorepos) now resolve affected stories correctly. Previously the changed paths never matched and no stories were selected. `watchFiles` patterns are matched against both project-relative and repository-relative paths.
  - **`download` (local storage)**: extracting baselines from a git branch now works from a subdirectory of the repository and with non-ASCII directory names.
  - **Baseline download**: a failed download (expired credentials, network error, ...) now aborts the run with `SW_E_BASELINE_DOWNLOAD_FAILED` instead of silently continuing and reporting every story as "new". A storage that simply has no baselines yet still works as before.
  - **Report**: images of different stories no longer overwrite each other when their titles differ only in non-alphanumeric characters (for example non-ASCII titles, or `Form/Input` and `Form-Input`).
  - The reporter is now resolved correctly when the install path contains spaces or non-ASCII characters.

## 1.9.2

### Patch Changes

- Updated dependencies [[`65dbde7`](https://github.com/macloud-developer/storywright/commit/65dbde73525a8bea3b08ac32b72f5766fa080ffa)]:
  - @storywright/report@1.9.2

## 1.9.1

### Patch Changes

- [#58](https://github.com/macloud-developer/storywright/pull/58) [`848796d`](https://github.com/macloud-developer/storywright/commit/848796d04e845de4ddd86cc7f24fc0770b637d40) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update dependencies (tsup to 9.0.0, @playwright/test to 1.64.1 for development)
- Updated dependencies [[`848796d`](https://github.com/macloud-developer/storywright/commit/848796d04e845de4ddd86cc7f24fc0770b637d40)]:
  - @storywright/report@1.9.1

## 1.9.0

### Minor Changes

- [#56](https://github.com/macloud-developer/storywright/pull/56) [`3aac0e9`](https://github.com/macloud-developer/storywright/commit/3aac0e9196f7a587dfef26d8f5324deff27f985f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (simple-git to 4.0.2, picomatch to 4.0.7)

### Patch Changes

- Updated dependencies [[`3aac0e9`](https://github.com/macloud-developer/storywright/commit/3aac0e9196f7a587dfef26d8f5324deff27f985f)]:
  - @storywright/report@1.9.0

## 1.8.0

### Minor Changes

- [`57f1c05`](https://github.com/macloud-developer/storywright/commit/57f1c05314c84fb10c6911257ac2c71704df089d) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(cli): wait for late-added and undecoded images before screenshots

  The image wait in `stabilizePage` ran only once, so images added to the DOM
  after the check (async fetches, Suspense, delayed renders) were missed and
  screenshots could be captured before they loaded.

  Stabilization now waits for network activity to settle (3s cap) to cover
  images not yet in the DOM and resources `document.images` cannot see (CSS
  backgrounds, video posters, SVG `<image>`), polls `document.images` until
  every image is complete (flipping lazy images to eager on each poll), and
  awaits `img.decode()` so loaded-but-undecoded images do not capture as blank
  areas. Timeouts now log a warning instead of silently proceeding.

### Patch Changes

- [`36f6558`](https://github.com/macloud-developer/storywright/commit/36f65585ceecef4655c5a7b34f4a12f8f72afec3) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (citty to 0.2.2, unconfig to 7.5.0, picomatch to 4.0.5)

- Updated dependencies [[`36f6558`](https://github.com/macloud-developer/storywright/commit/36f65585ceecef4655c5a7b34f4a12f8f72afec3)]:
  - @storywright/report@1.8.0

## 1.7.2

### Patch Changes

- [`60be3e5`](https://github.com/macloud-developer/storywright/commit/60be3e5d2e04e9fe2c99bc094e38f8ab794630b6) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(report): show the actual screenshot for new stories

  New stories (no baseline) were reported with an empty `actual`, so the report
  showed nothing for them. When a baseline is missing under `updateSnapshots:
  'none'`, Playwright skips screenshot capture, so the generated test attaches a
  fallback screenshot itself. That fallback used `testInfo.attach({ body })`,
  which Playwright keeps in memory without a `path` — and the reporter only
  copies attachments that expose a `path`, so the image was dropped.

  The fallback now writes the screenshot to `testInfo.outputPath()` and attaches
  it via `{ path }`, matching how Playwright's native diff attachments behave, so
  new-story actual images reach the report.

## 1.7.1

### Patch Changes

- [`ae50c86`](https://github.com/macloud-developer/storywright/commit/ae50c86e7d1bc3bc4e1266aa6cb25a5d5d433525) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(core): preserve baselines outside the diff during diff-only `update`

  `storywright update` (diff-only, the default without `--all`) previously
  skipped downloading existing baselines, so only the changed stories were
  written to `baselineDir` and uploaded. With archive storage this replaced the
  stored baseline with diff-only content (or, when uploaded per-shard, let
  shard archives overwrite each other), so updates were effectively lost.

  Now a diff-only `update` downloads the existing baseline first. Playwright's
  `--update-snapshots` only rewrites the stories that ran, so stories outside
  the diff are preserved and re-uploaded intact. Full updates (`--all`) still
  skip the download and regenerate every story from scratch.

  Also warns when running `update --upload --shard` in diff-only mode, since
  per-shard archive uploads can overwrite other shards' baselines (prefer a
  single aggregated upload or `compression: 'none'`).

## 1.7.0

### Patch Changes

- Updated dependencies [[`0de1541`](https://github.com/macloud-developer/storywright/commit/0de15413b53042aeb208049074c35ba5ca1d79c2)]:
  - @storywright/report@1.7.0

## 1.6.2

### Patch Changes

- [`cbe66d3`](https://github.com/macloud-developer/storywright/commit/cbe66d30921eed9883adb263a859d50730a6b86e) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix: show actual screenshot for new stories; fix Failed count in GitHub notification

  - New stories (no baseline) now show the actual screenshot in the HTML report.
    Playwright skips screenshot capture when the baseline is missing, so the test
    now explicitly captures and attaches one on failure.
  - GitHub PR comment no longer double-counts new stories as Failed.
    The ❌ Failed row now uses the diff-entry count (type === 'diff') instead of
    summary.failed, which included baseline-missing failures.

- [`b1ec4b9`](https://github.com/macloud-developer/storywright/commit/b1ec4b9bb15b2688efb0ad28c5f9425539793500) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix: remove diff ratio percentage display (was always 0.0%)

  The Playwright reporter hardcoded `diffRatio: 0` for every entry, so every diff was shown as `0.0%` across the HTML report (card badge, sidebar meta line), CLI reporter, and GitHub PR comment table. Remove the percentage display and the Diff column in the PR comment until we actually compute the ratio.

- Updated dependencies [[`b1ec4b9`](https://github.com/macloud-developer/storywright/commit/b1ec4b9bb15b2688efb0ad28c5f9425539793500)]:
  - @storywright/report@1.6.2

## 1.6.1

### Patch Changes

- Updated dependencies [[`3e1124a`](https://github.com/macloud-developer/storywright/commit/3e1124a7a348429a80b88d0aabd9420dbea1a119)]:
  - @storywright/report@1.6.1

## 1.6.0

### Minor Changes

- [`3517955`](https://github.com/macloud-developer/storywright/commit/3517955c6eab3079d09a0c44969ba03ab2185029) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat: add GitHub PR comment notification for VRT results

  Add `@storywright/notifier-github` package and notification infrastructure to post VRT results as GitHub PR comments. Supports GitHub Actions, CircleCI, and generic CI environments.

  - `storywright notify github` CLI subcommand with dry-run support
  - Automatic notification after `storywright test` via `config.notifiers`
  - Report URL template resolution with `${prNumber}`, `${branch}`, `${sha}` variables
  - `on-diff` / `on-error` / `always` notification conditions
  - Comment upsert with pagination (no duplicates)
  - `collapseOnPass` option to fold details when all tests pass

## 1.5.0

### Minor Changes

- Add Slide tab for side-by-side image comparison with draggable divider, preserve image tab selection across virtual scroll, and add seed report generator for development.

### Patch Changes

- Updated dependencies []:
  - @storywright/report@1.5.0

## 1.4.1

### Patch Changes

- [`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - docs: add package READMEs for npm publish pages

- [`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(cli): set `updateSnapshots` explicitly to prevent false diff classification

  Playwright defaults to `updateSnapshots: 'missing'`, which auto-creates snapshot files for new stories. These persist in `snapshotDir` across runs, causing subsequent runs to classify new stories as "diff" instead of "new". Now explicitly sets `updateSnapshots: 'none'` during test mode and `'all'` during update mode.

- Updated dependencies [[`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f)]:
  - @storywright/report@1.4.1

## 1.4.0

### Patch Changes

- Updated dependencies [[`1b66943`](https://github.com/macloud-developer/storywright/commit/1b669430c9d21020c9afec15ced30c2782c5a99a)]:
  - @storywright/report@1.4.0

## 1.3.1

### Patch Changes

- [`f427233`](https://github.com/macloud-developer/storywright/commit/f427233e1c562fae1f32c1d09593570c1124f6c2) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(deps): bump simple-git minimum version to ^3.32.3 for CVE fix (GHSA-9p95-fxvg-qgq2)

## 1.3.0

### Minor Changes

- [`2d3aab9`](https://github.com/macloud-developer/storywright/commit/2d3aab9bdd07f02d2031e737f559219421bf320d) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat(storage): make baseline storage branch configurable via `storage.branch`

  The S3 storage branch prefix was previously hardcoded to `"current"`, causing a
  mismatch with CI workflows that download baselines from `"main"`. This led to
  diff-only updates overwriting shard archives without existing baselines, resulting
  in baseline loss and false "new" detections.

  Added `storage.branch` config option (default: `"main"`) that controls the S3
  prefix used for baseline upload and download. All hardcoded branch references in
  engine, API, and CLI upload command now use this config value.

### Patch Changes

- [`4b8fc17`](https://github.com/macloud-developer/storywright/commit/4b8fc179f9e0b017e89a40ca6d789a55d5a3df29) Thanks [@kubotak-is](https://github.com/kubotak-is)! - fix(reporter): use expected attachment instead of diff to determine new vs diff status

  Previously, the reporter checked for the presence of a "diff" image attachment to
  distinguish between "new" and "diff" test entries. This caused tests with existing
  baselines to be incorrectly classified as "new" when the diff image was not generated
  (e.g., test failure before screenshot comparison). Now checks for "expected" attachment
  instead, which reliably indicates that a baseline exists.

## 1.2.1

### Patch Changes

- Updated dependencies [[`b362d44`](https://github.com/macloud-developer/storywright/commit/b362d44b8f155ea5f73813b9117c1757c00d3357)]:
  - @storywright/report@1.2.1

## 1.2.0

### Minor Changes

- [#36](https://github.com/macloud-developer/storywright/pull/36) [`5314888`](https://github.com/macloud-developer/storywright/commit/5314888c5308314e39f0a6bf250c74ada46ca1e0) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Migrate toolchain to Vite+ (vite-plus), replacing Vite 6 + Vitest 3 + Biome with a unified toolchain. Upgrade to Vite 8, Vitest 4.1, and @sveltejs/vite-plugin-svelte v7. Rewrite imports from vite/vitest to vite-plus. Replace Biome with oxlint/oxfmt via vp check.

### Patch Changes

- Updated dependencies [[`5314888`](https://github.com/macloud-developer/storywright/commit/5314888c5308314e39f0a6bf250c74ada46ca1e0)]:
  - @storywright/report@1.2.0

## 1.1.1

### Patch Changes

- Updated dependencies [[`13795f1`](https://github.com/macloud-developer/storywright/commit/13795f1cfd95b538adc954353bba6e88fe7a2ca5)]:
  - @storywright/report@1.1.1

## 1.1.0

### Minor Changes

- [`0bf8177`](https://github.com/macloud-developer/storywright/commit/0bf8177c81e3c71e859bd5f84694f0a52359bb5d) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add `baseBranchDiffDepth` config option and `--base-branch-diff-depth` CLI flag for proper diff detection on the base branch. Fix corrupted favicon base64 data in HTML report.

## 1.0.0

### Major Changes

- [`1d6828a`](https://github.com/macloud-developer/storywright/commit/1d6828a6d6044eee4ebf2354199a2ec45e3a2757) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add SVG logo branding and embed favicon in HTML report

### Patch Changes

- Updated dependencies [[`1d6828a`](https://github.com/macloud-developer/storywright/commit/1d6828a6d6044eee4ebf2354199a2ec45e3a2757)]:
  - @storywright/report@1.0.0

## 0.5.9

### Patch Changes

- [`46475bb`](https://github.com/macloud-developer/storywright/commit/46475bba85e209f901d65f1cacdf9e208d878cd7) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Show all test results (including Pass) in the HTML report

  - Rename `FailureEntry` to `TestEntry` with new `'pass'` type
  - Rename `failures` to `entries` across CLI and report packages
  - Add Pass filter button in report sidebar
  - Pass entries show green checkCircle icon and PASS badge, no image tabs

- Updated dependencies [[`46475bb`](https://github.com/macloud-developer/storywright/commit/46475bba85e209f901d65f1cacdf9e208d878cd7)]:
  - @storywright/report@0.5.9

## 0.5.8

### Patch Changes

- [`0ff461e`](https://github.com/macloud-developer/storywright/commit/0ff461e545488714eec484dc12b59e4ee3a968c7) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Extract page stabilization logic into `@storywright/cli/playwright/stabilize` module
  - Add `initPage()` and `stabilizePage()` as public API for reproducible screenshot setup
  - Simplify test-generator template from ~120 lines to ~55 lines
  - No behavioral changes to the stabilization logic

## 0.5.7

### Patch Changes

- [`27ea5e3`](https://github.com/macloud-developer/storywright/commit/27ea5e35e96bc9f3edd78dc1ac0b28a41316cd84) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix WebKit screenshot capturing blank images on ARM environments
  - Reorder stabilization: run rAF settle before image load checks so the framework has finished adding all `<img>` elements to the DOM
  - Remove `img.decode()` which caused ~2x slowdown on WebKit ARM without fixing the blank image issue
  - Fixes issue where expected screenshots on WebKit (Mobile Safari) captured placeholder/blank images during update

## 0.5.6

### Patch Changes

- [`27ea5e3`](https://github.com/macloud-developer/storywright/commit/27ea5e35e96bc9f3edd78dc1ac0b28a41316cd84) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix WebKit screenshot capturing images before decode completes
  - Add `img.decode()` after image load wait to ensure bitmaps are fully decoded before screenshot
  - Fixes issue where expected screenshots on WebKit (Mobile Safari) captured placeholder/blank images, especially on ARM environments

## 0.5.5

### Patch Changes

- [`333db4d`](https://github.com/macloud-developer/storywright/commit/333db4d8615c52cc61bcd86af4e825c322d47e21) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix CI timeout during update and add S3 transfer progress logging
  - Skip unnecessary baseline download during `storywright update` (fixes CircleCI no-output timeout)
  - Add `onProgress` callback to `DownloadOptions` / `UploadOptions` for S3 transfer progress
  - S3 adapter now logs progress for archive download/extract, individual file transfers, and archive compression/upload

## 0.5.4

### Patch Changes

- [`2160b8c`](https://github.com/macloud-developer/storywright/commit/2160b8c941150ef9b737b6765e6db5e7f89e1263) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix report merge to copy shard assets directories

  - `storywright report --merge` now copies `assets/` directories from each shard report into the merged report directory
  - Fixes broken image links (expected/actual/diff) in merged HTML reports

- [`f46dcf3`](https://github.com/macloud-developer/storywright/commit/f46dcf33451a4699aa8d7443082f00269d5b82fa) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement tar.zst/tar.gz archive compression for S3 storage adapter
  - Upload: bundle files into a single tar archive, compress with zstd or gzip, multipart upload via `@aws-sdk/lib-storage`
  - Download: auto-detect compression from file extension, decompress and extract; falls back to individual file download for backward compatibility
  - Add `--shard` option to `upload` command for shard-aware archive naming
  - Clean up stale archives when shard count or compression format changes

## 0.5.3

### Patch Changes

- [`56f6957`](https://github.com/macloud-developer/storywright/commit/56f69576e31ad53d7f746c0fd30c511139f9a031) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Propagate exit code from `updateBaselines()` so CI correctly fails on test errors

## 0.5.2

### Patch Changes

- [`0306903`](https://github.com/macloud-developer/storywright/commit/0306903d8c9c1a9c7c3d69c36b06370d06362829) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix S3 storage adapter ESM compatibility by replacing `createRequire()` with dynamic `import()`

## 0.5.1

### Patch Changes

- [`d97f89d`](https://github.com/macloud-developer/storywright/commit/d97f89d4d6136527a766e6b664fcfa839955cd21) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add parallel options to `update` command and update README documentation
  - `storywright update` に `--workers`, `--shard`, `--browsers`, `--filter`, `--retries` オプションを追加
  - README に `test` コマンドの `--workers` オプションを追記
  - README の `update` コマンドセクションにオプション説明を追加

## 0.5.0

### Minor Changes

- [`98e1df2`](https://github.com/macloud-developer/storywright/commit/98e1df2ac72be0d5b0f39939c351b4f991f6e203) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add lazy loading and image preload to report, fix CLI version injection
  - DiffCard に IntersectionObserver を導入し、ビューポート付近に入るまで画像を読み込まないようにした
  - ImageTabs で全タブの画像を非表示 img で同時にプリロードし、タブ切り替えを瞬時にした
  - CLI のバージョンを package.json からビルド時に自動注入するようにした

### Patch Changes

- Updated dependencies [[`98e1df2`](https://github.com/macloud-developer/storywright/commit/98e1df2ac72be0d5b0f39939c351b4f991f6e203)]:
  - @storywright/report@0.5.0

## 0.4.1

### Patch Changes

- [`b7f9450`](https://github.com/macloud-developer/storywright/commit/b7f9450cb8bbff1357e02de679a19bde1165d322) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix report crash when retries produce duplicate failure entries

  - Reporter now keeps only the final retry result per test (Map instead of array)
  - DiffCardList uses unique keys to prevent Svelte duplicate key errors

- [`8431e84`](https://github.com/macloud-developer/storywright/commit/8431e849fe340c249ee320f91a3ee0aa6661f87c) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Remove `!vrt` tag filtering (incompatible with Storybook 8) and document `exclude` patterns

- Updated dependencies [[`b7f9450`](https://github.com/macloud-developer/storywright/commit/b7f9450cb8bbff1357e02de679a19bde1165d322)]:
  - @storywright/report@0.4.1

## 0.4.0

### Minor Changes

- [`fabb6cf`](https://github.com/macloud-developer/storywright/commit/fabb6cffb249c17f55bc8b174de0e5bd75a4c23c) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Add `retries` configuration option for flaky test retry
  - New `retries` field in `storywright.config.ts` (default: `0`)
  - New `--retries` CLI option to override config

## 0.3.9

### Patch Changes

- [`063546a`](https://github.com/macloud-developer/storywright/commit/063546a62a522303586582df04929dfc71cf507b) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix Storybook loading screen being captured in screenshots
  - Wait for actual story content to render inside `#storybook-root` (not just DOM presence)
  - Also detect portal-rendered content (modals, overlays) placed directly on `document.body`

## 0.3.8

### Patch Changes

- [`0cad3fd`](https://github.com/macloud-developer/storywright/commit/0cad3fd02b46a5ba62edab03ad7e591a8b06fea1) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Optimize test execution with file splitting, parallel baseline download, and CI diff-only
  - Split stories into chunks of 50 per test file for better Playwright worker/shard distribution
  - Download baselines in parallel with Storybook build to reduce total pipeline time
  - Enable `--diff-only` by default in CI environments (`process.env.CI`)

## 0.3.7

### Patch Changes

- [`e59c5f2`](https://github.com/macloud-developer/storywright/commit/e59c5f2f7619b9cab9d2a517f64e50ed4a32955d) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Improve test execution speed with faster page load strategy and higher parallelism
  - Switch `waitUntil` from `networkidle` (500ms idle wait) to `domcontentloaded`
    since fonts, images, and render stability are already checked explicitly
  - Increase default workers from 50% to 100% of CPU cores since VRT is I/O bound

## 0.3.6

### Patch Changes

- [`480bd73`](https://github.com/macloud-developer/storywright/commit/480bd73c7b26a3e6eac9e30dd0cf5b9605f69657) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Wait for all images to load before taking screenshots

  Add `img.complete` check for all `<img>` elements to prevent capturing
  placeholder or broken image states from lazy-loaded or dynamically sourced images.

## 0.3.5

### Patch Changes

- [`e6ad199`](https://github.com/macloud-developer/storywright/commit/e6ad19961390a86fd66b24faeeb5c49cd2a2ee83) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix waitForSelector timeout for portal, hidden dialog, and overlay components

  Use `state: 'attached'` instead of default `visible` for `#storybook-root`
  check. This fixes timeout errors for stories using portals, unopened dialogs,
  conditional rendering, and fixed-position overlays.

## 0.3.4

### Patch Changes

- [`7c41c70`](https://github.com/macloud-developer/storywright/commit/7c41c70151d86346ecaeaa3ebe093c8dcec3acbb) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix screenshot timing for portal/modal components

  Relax `#storybook-root > *` to `#storybook-root` so components rendered
  outside the root via portals are not missed. Add requestAnimationFrame
  wait for async render stabilization.

## 0.3.3

### Patch Changes

- [`23171a5`](https://github.com/macloud-developer/storywright/commit/23171a50b9d4646d89ef2258f15ece9e118983f6) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Show Playwright test progress in real-time during test and update commands

  Switched test execution from buffered to inherited stdio so Playwright's
  list reporter output (test names, pass/fail, timing) is visible as tests run.

## 0.3.2

### Patch Changes

- [`9e679bd`](https://github.com/macloud-developer/storywright/commit/9e679bdc38eb32e0ea1b6c837905574b5fcc44ff) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Wait for story render and font loading before taking screenshots

  Add `#storybook-root > *` selector wait and `document.fonts.ready` check
  after `networkidle` to prevent capturing loading states.

## 0.3.1

### Patch Changes

- [`8bbe738`](https://github.com/macloud-developer/storywright/commit/8bbe7384d906a1f1c81f9120c917ede271ed88cc) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Remove locale and timezone from snapshot filenames to simplify paths

  Snapshot filenames now use `{arg}-{projectName}{ext}` instead of including
  locale and timezone, which caused issues with timezone slashes (e.g. Asia/Tokyo)
  creating unexpected directories.

## 0.3.0

### Minor Changes

- [`ff0e066`](https://github.com/macloud-developer/storywright/commit/ff0e066010d7687190ffa8b45ca41219880c6469) Thanks [@kubotak-is](https://github.com/kubotak-is)! - BREAKING: Drop Storybook 7 support and raise minimum Node.js to 20
  - Remove `compatibility: 'v7'` option (only `'auto' | 'v8'` supported)
  - Remove Storybook 7 `stories` key normalization from index.json parser
  - Raise minimum Node.js version from 18 to 20 across all packages
  - Storywright now requires Storybook 8 or later

## 0.2.0

### Minor Changes

- [`ee53ae3`](https://github.com/macloud-developer/storywright/commit/ee53ae3ab8e4771defa2cbac2b8e9510bcd66c48) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat(storage): add git-based baseline extraction for local storage CI support
  - Flatten `LocalStorageAdapter` to store baselines directly in `baselineDir/` (no branch subdirectories)
  - Add `downloadFromGit()` method using `git ls-tree` + `git show` for cross-platform binary-safe extraction
  - Fix `updateBaselines()` to correctly save snapshots back to `baselineDir` from `snapshotDir`
  - Add self-copy guard in `upload()` to prevent `ERR_FS_CP_EINVAL`
  - Update `init` command to use granular `.gitignore` patterns (`.storywright/tmp/`, `.storywright/report/`)
  - Update `download` command and Programmatic API to use git extraction for local storage
