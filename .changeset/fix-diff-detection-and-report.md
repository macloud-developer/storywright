---
"@storywright/cli": patch
---

Fix several cases where visual changes could go unnoticed or be reported incorrectly.

- **diff-only**: renamed files are now detected. Previously a renamed component or story file matched neither its old nor its new path and its stories were skipped.
- **diff-only**: projects located in a subdirectory of the git repository (monorepos) now resolve affected stories correctly. Previously the changed paths never matched and no stories were selected. `watchFiles` patterns are matched against both project-relative and repository-relative paths.
- **`download` (local storage)**: extracting baselines from a git branch now works from a subdirectory of the repository and with non-ASCII directory names.
- **Baseline download**: a failed download (expired credentials, network error, ...) now aborts the run with `SW_E_BASELINE_DOWNLOAD_FAILED` instead of silently continuing and reporting every story as "new". A storage that simply has no baselines yet still works as before.
- **Report**: images of different stories no longer overwrite each other when their titles differ only in non-alphanumeric characters (for example non-ASCII titles, or `Form/Input` and `Form-Input`).
- The reporter is now resolved correctly when the install path contains spaces or non-ASCII characters.
