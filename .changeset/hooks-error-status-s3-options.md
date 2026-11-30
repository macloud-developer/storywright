---
"@storywright/cli": minor
"@storywright/report": minor
"@storywright/storage-s3": minor
"@storywright/notifier-github": minor
---

Implement screenshot hooks, report capture errors separately, and support S3-compatible storage.

- **Hooks now run.** `hooks.beforeScreenshot` / `hooks.afterScreenshot` were accepted by the config but never called. They are now executed around each screenshot. Hooks must be defined in `storywright.config.{ts,js,mjs}` (they are loaded inside Playwright workers).
- **New `error` entry type.** A story that fails without reaching a comparison (timeout, render error, failing hook) was reported as a **New** story. It is now reported as **Error** with its message, in `summary.json` (`type: "error"`, `error`), the CLI summary, the HTML report and the GitHub PR comment. `summary.failed` still includes these stories.
- **Exit code `2` for execution errors.** Commands that fail with an error (invalid config, Storybook build failure, unreachable baseline storage, ...) now exit with `2` as documented, instead of `1`. A run where Playwright fails although no story failed also exits with `2` instead of `0`.
- **S3-compatible storage.** `storage.s3` accepts `endpoint`, `forcePathStyle`, `serverSideEncryption` (`"AES256"` | `"aws:kms"` | `false`) and `kmsKeyId`. Defaults are unchanged.
- **Playwright `>=1.45` is required.** The peer dependency range now matches the `page.clock` API that Storywright already depended on; older versions failed at runtime.
