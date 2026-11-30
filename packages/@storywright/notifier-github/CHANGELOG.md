# @storywright/notifier-github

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
  - @storywright/cli@2.0.0

## 1.2.0

### Minor Changes

- [#64](https://github.com/macloud-developer/storywright/pull/64) [`cf35e31`](https://github.com/macloud-developer/storywright/commit/cf35e310252189d52f6e0bb082c66214140a1bee) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement screenshot hooks, report capture errors separately, and support S3-compatible storage.

  - **Hooks now run.** `hooks.beforeScreenshot` / `hooks.afterScreenshot` were accepted by the config but never called. They are now executed around each screenshot. Hooks must be defined in `storywright.config.{ts,js,mjs}` (they are loaded inside Playwright workers).
  - **New `error` entry type.** A story that fails without reaching a comparison (timeout, render error, failing hook) was reported as a **New** story. It is now reported as **Error** with its message, in `summary.json` (`type: "error"`, `error`), the CLI summary, the HTML report and the GitHub PR comment. `summary.failed` still includes these stories.
  - **Exit code `2` for execution errors.** Commands that fail with an error (invalid config, Storybook build failure, unreachable baseline storage, ...) now exit with `2` as documented, instead of `1`. A run where Playwright fails although no story failed also exits with `2` instead of `0`.
  - **S3-compatible storage.** `storage.s3` accepts `endpoint`, `forcePathStyle`, `serverSideEncryption` (`"AES256"` | `"aws:kms"` | `false`) and `kmsKeyId`. Defaults are unchanged.
  - **Playwright `>=1.45` is required.** The peer dependency range now matches the `page.clock` API that Storywright already depended on; older versions failed at runtime.

## 1.1.2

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

- Updated dependencies [[`cbe66d3`](https://github.com/macloud-developer/storywright/commit/cbe66d30921eed9883adb263a859d50730a6b86e), [`b1ec4b9`](https://github.com/macloud-developer/storywright/commit/b1ec4b9bb15b2688efb0ad28c5f9425539793500)]:
  - @storywright/cli@1.6.2

## 1.1.1

### Patch Changes

- [`9f9f7b1`](https://github.com/macloud-developer/storywright/commit/9f9f7b15e470754091899c468b3933b6fdeafc7c) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat(notifier-github): translate PR comment to English and add emoji accents

  The GitHub PR comment is now fully English (previously mixed Japanese and English) and uses emoji accents for better visual hierarchy: 📸 for the report title, ✅/🔴/💥 for status, 📋/✅/✨/❌/⏭️ for the counts table, 🌐/⏱️ for browser/duration, 🔍 for the diff list, and 🔗 for the report link.

- Updated dependencies []:
  - @storywright/cli@1.6.1

## 1.1.0

### Minor Changes

- [`3517955`](https://github.com/macloud-developer/storywright/commit/3517955c6eab3079d09a0c44969ba03ab2185029) Thanks [@kubotak-is](https://github.com/kubotak-is)! - feat: add GitHub PR comment notification for VRT results

  Add `@storywright/notifier-github` package and notification infrastructure to post VRT results as GitHub PR comments. Supports GitHub Actions, CircleCI, and generic CI environments.
  - `storywright notify github` CLI subcommand with dry-run support
  - Automatic notification after `storywright test` via `config.notifiers`
  - Report URL template resolution with `${prNumber}`, `${branch}`, `${sha}` variables
  - `on-diff` / `on-error` / `always` notification conditions
  - Comment upsert with pagination (no duplicates)
  - `collapseOnPass` option to fold details when all tests pass

### Patch Changes

- Updated dependencies [[`3517955`](https://github.com/macloud-developer/storywright/commit/3517955c6eab3079d09a0c44969ba03ab2185029)]:
  - @storywright/cli@1.6.0
