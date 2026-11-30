---
"@storywright/cli": major
"@storywright/report": major
"@storywright/storage-s3": major
"@storywright/notifier-github": major
---

Wait for play functions, report failing stories as errors, and drop Node.js 20.

**Breaking changes**

- **Node.js `>=22` is required.** Node.js 20 reached end of life on 2026-04-30.
- **Storybook `>=10` is required.** Storybook 8 and 9 are no longer tested. They are not blocked, but Storywright prints a warning when it detects them in a static build.
- **Screenshots of stories with a play function can change.** Storywright now waits for Storybook to finish rendering a story, including its play function, before taking the screenshot. Previously the screenshot could be taken while the play function was still running. Re-create the baselines of affected stories with `storywright update`.
- **Stories that fail in Storybook are reported as errors.** A story whose play function throws, that raises an unhandled error while playing, that fails to render, or that does not exist is now reported as **Error** and is not captured. Previously Storybook's error screen was captured and reported as a new story or a diff, and `storywright update` saved it as the baseline.
- **The `storybook.compatibility` option is removed.** It never had any effect. Delete it from `storywright.config.ts`; TypeScript reports it as an unknown property.

**Other changes**

- Documentation: CI examples use Node.js 24 and current versions of the GitHub Actions.
