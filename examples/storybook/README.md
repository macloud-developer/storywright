# Storywright example: Storybook

A small Storybook project (plain HTML, no UI framework) for running Storywright end to end against a real Storybook build and a real browser. It is a private workspace package and is not published.

## Setup

```bash
vp install
vp run build                      # build @storywright/cli
cd examples/storybook
npx playwright install chromium   # first time only
```

## Usage

```bash
pnpm run vrt:update     # build Storybook if needed and create baselines
pnpm run vrt:test       # compare against the baselines
pnpm run vrt:failures   # also run the stories that fail on purpose
pnpm run storybook      # open Storybook at http://localhost:6006
```

Storybook is only built when `storybook-static/` does not exist. After changing a story, delete `storybook-static/` or run `pnpm run build-storybook`.

Baselines (`.storywright/baselines/`) are not committed: screenshots differ between operating systems, so create them locally with `vrt:update`.

## Stories

| Story                             | What it is for                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `Basic/Button: Primary`           | No play function: the baseline case                                              |
| `Play/Counter: Initial`           | Counter at 0                                                                     |
| `Play/Counter: ClickedThreeTimes` | A fast play function. Expected screenshot: 3                                     |
| `Play/Counter: SlowPlay`          | A play function that takes about 2.5 seconds. Expected screenshot: 5             |
| `Hooks/Banner: Default`           | The `beforeScreenshot` hook in `storywright.config.ts` removes the cookie banner |
| `Failures/Broken: PlayThrows`     | The play function fails an assertion. Only run by `vrt:failures`                 |
| `Failures/Broken: RenderThrows`   | Rendering throws. Only run by `vrt:failures`                                     |
