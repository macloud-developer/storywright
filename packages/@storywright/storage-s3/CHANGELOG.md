# @storywright/storage-s3

## 2.0.1

### Patch Changes

- [#69](https://github.com/macloud-developer/storywright/pull/69) [`bec1454`](https://github.com/macloud-developer/storywright/commit/bec14541af819b124739377f880998300656bb6c) Thanks [@mine-laki](https://github.com/mine-laki)! - Update `tar` to v8 to fix security advisories in v7. The archive format is unchanged, so existing baselines can still be read.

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

## 1.4.0

### Minor Changes

- [#64](https://github.com/macloud-developer/storywright/pull/64) [`cf35e31`](https://github.com/macloud-developer/storywright/commit/cf35e310252189d52f6e0bb082c66214140a1bee) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement screenshot hooks, report capture errors separately, and support S3-compatible storage.

  - **Hooks now run.** `hooks.beforeScreenshot` / `hooks.afterScreenshot` were accepted by the config but never called. They are now executed around each screenshot. Hooks must be defined in `storywright.config.{ts,js,mjs}` (they are loaded inside Playwright workers).
  - **New `error` entry type.** A story that fails without reaching a comparison (timeout, render error, failing hook) was reported as a **New** story. It is now reported as **Error** with its message, in `summary.json` (`type: "error"`, `error`), the CLI summary, the HTML report and the GitHub PR comment. `summary.failed` still includes these stories.
  - **Exit code `2` for execution errors.** Commands that fail with an error (invalid config, Storybook build failure, unreachable baseline storage, ...) now exit with `2` as documented, instead of `1`. A run where Playwright fails although no story failed also exits with `2` instead of `0`.
  - **S3-compatible storage.** `storage.s3` accepts `endpoint`, `forcePathStyle`, `serverSideEncryption` (`"AES256"` | `"aws:kms"` | `false`) and `kmsKeyId`. Defaults are unchanged.
  - **Playwright `>=1.45` is required.** The peer dependency range now matches the `page.clock` API that Storywright already depended on; older versions failed at runtime.

## 1.3.1

### Patch Changes

- [#58](https://github.com/macloud-developer/storywright/pull/58) [`848796d`](https://github.com/macloud-developer/storywright/commit/848796d04e845de4ddd86cc7f24fc0770b637d40) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (@aws-sdk/client-s3 and @aws-sdk/lib-storage to 3.1156.0)

## 1.3.0

### Minor Changes

- [#56](https://github.com/macloud-developer/storywright/pull/56) [`3aac0e9`](https://github.com/macloud-developer/storywright/commit/3aac0e9196f7a587dfef26d8f5324deff27f985f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (@aws-sdk/client-s3 and @aws-sdk/lib-storage to 3.1150.0, tar to 7.5.22, zstd-napi to 0.0.13)

## 1.2.2

### Patch Changes

- [`36f6558`](https://github.com/macloud-developer/storywright/commit/36f65585ceecef4655c5a7b34f4a12f8f72afec3) Thanks [@kubotak-is](https://github.com/kubotak-is)! - chore(deps): update runtime dependencies (@aws-sdk/client-s3 and @aws-sdk/lib-storage to 3.1080.0, tar to 7.5.19)

## 1.2.1

### Patch Changes

- [`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f) Thanks [@kubotak-is](https://github.com/kubotak-is)! - docs: add package READMEs for npm publish pages

- Updated dependencies [[`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f), [`f89eb0b`](https://github.com/macloud-developer/storywright/commit/f89eb0bb811fc3cd67b94b48f6bd541858e6160f)]:
  - @storywright/cli@1.4.1

## 1.2.0

### Minor Changes

- [#36](https://github.com/macloud-developer/storywright/pull/36) [`5314888`](https://github.com/macloud-developer/storywright/commit/5314888c5308314e39f0a6bf250c74ada46ca1e0) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Migrate toolchain to Vite+ (vite-plus), replacing Vite 6 + Vitest 3 + Biome with a unified toolchain. Upgrade to Vite 8, Vitest 4.1, and @sveltejs/vite-plugin-svelte v7. Rewrite imports from vite/vitest to vite-plus. Replace Biome with oxlint/oxfmt via vp check.

### Patch Changes

- Updated dependencies [[`5314888`](https://github.com/macloud-developer/storywright/commit/5314888c5308314e39f0a6bf250c74ada46ca1e0)]:
  - @storywright/cli@1.2.0

## 1.1.6

### Patch Changes

- [`fdbacfa`](https://github.com/macloud-developer/storywright/commit/fdbacfa184846fc224cc3fd981a1b17c2da397e9) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix peerDependencies to use semver range (`^`) instead of exact version for `@storywright/cli` compatibility

## 1.1.5

### Patch Changes

- Updated dependencies [[`46475bb`](https://github.com/macloud-developer/storywright/commit/46475bba85e209f901d65f1cacdf9e208d878cd7)]:
  - @storywright/cli@0.5.9

## 1.1.4

### Patch Changes

- Updated dependencies [[`0ff461e`](https://github.com/macloud-developer/storywright/commit/0ff461e545488714eec484dc12b59e4ee3a968c7)]:
  - @storywright/cli@0.5.8

## 1.1.3

### Patch Changes

- Updated dependencies [[`27ea5e3`](https://github.com/macloud-developer/storywright/commit/27ea5e35e96bc9f3edd78dc1ac0b28a41316cd84)]:
  - @storywright/cli@0.5.7

## 1.1.2

### Patch Changes

- Updated dependencies [[`27ea5e3`](https://github.com/macloud-developer/storywright/commit/27ea5e35e96bc9f3edd78dc1ac0b28a41316cd84)]:
  - @storywright/cli@0.5.6

## 1.1.1

### Patch Changes

- [`333db4d`](https://github.com/macloud-developer/storywright/commit/333db4d8615c52cc61bcd86af4e825c322d47e21) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix CI timeout during update and add S3 transfer progress logging

  - Skip unnecessary baseline download during `storywright update` (fixes CircleCI no-output timeout)
  - Add `onProgress` callback to `DownloadOptions` / `UploadOptions` for S3 transfer progress
  - S3 adapter now logs progress for archive download/extract, individual file transfers, and archive compression/upload

- Updated dependencies [[`333db4d`](https://github.com/macloud-developer/storywright/commit/333db4d8615c52cc61bcd86af4e825c322d47e21)]:
  - @storywright/cli@0.5.5

## 1.1.0

### Minor Changes

- [`f46dcf3`](https://github.com/macloud-developer/storywright/commit/f46dcf33451a4699aa8d7443082f00269d5b82fa) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Implement tar.zst/tar.gz archive compression for S3 storage adapter
  - Upload: bundle files into a single tar archive, compress with zstd or gzip, multipart upload via `@aws-sdk/lib-storage`
  - Download: auto-detect compression from file extension, decompress and extract; falls back to individual file download for backward compatibility
  - Add `--shard` option to `upload` command for shard-aware archive naming
  - Clean up stale archives when shard count or compression format changes

### Patch Changes

- Updated dependencies [[`2160b8c`](https://github.com/macloud-developer/storywright/commit/2160b8c941150ef9b737b6765e6db5e7f89e1263), [`f46dcf3`](https://github.com/macloud-developer/storywright/commit/f46dcf33451a4699aa8d7443082f00269d5b82fa)]:
  - @storywright/cli@0.5.4

## 1.0.2

### Patch Changes

- [`d6d00e8`](https://github.com/macloud-developer/storywright/commit/d6d00e8d743abf5ba68ab52434ec476acef87518) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix S3 download missing files when >1000 objects exist by adding ListObjectsV2 pagination

## 1.0.1

### Patch Changes

- [`bedda3c`](https://github.com/macloud-developer/storywright/commit/bedda3c12372a7912ee770f1e35e8894c0a2a247) Thanks [@kubotak-is](https://github.com/kubotak-is)! - Fix peerDependencies to accept any version of @storywright/cli

## 1.0.0

### Patch Changes

- Updated dependencies [[`ee53ae3`](https://github.com/macloud-developer/storywright/commit/ee53ae3ab8e4771defa2cbac2b8e9510bcd66c48)]:
  - @storywright/cli@0.2.0
