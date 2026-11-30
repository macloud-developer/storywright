// End-to-end check of the built CLI against this Storybook and a real browser.
// Usage (from examples/storybook, after `vp run build` at the repository root):
//   node scripts/e2e.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const summaryPath = path.join(root, ".storywright", "report", "summary.json");
const baselineDir = path.join(root, ".storywright", "baselines");

const STORIES = [
  "Basic/Button: Primary",
  "Hooks/Banner: Default",
  "Play/Counter: Clicked Three Times",
  "Play/Counter: Initial",
  "Play/Counter: Slow Play",
];

function storywright(args, env = {}) {
  console.log(`\n$ storywright ${args.join(" ")}`);
  const result = spawnSync("npx", ["storywright", ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  return result.status;
}

function readSummary() {
  return JSON.parse(fs.readFileSync(summaryPath, "utf-8"));
}

function names(entries) {
  return entries.map((entry) => `${entry.story}: ${entry.variant}`).sort();
}

function baselines() {
  return fs
    .readdirSync(baselineDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

function step(title, run) {
  console.log(`\n=== ${title}`);
  run();
  console.log(`ok: ${title}`);
}

// Start from scratch so the result does not depend on earlier runs. The
// Storybook build is removed as well, so story changes are always picked up.
for (const dir of [".storywright", "storybook-static", "test-results"]) {
  fs.rmSync(path.join(root, dir), { recursive: true, force: true });
}

step("update --all creates a baseline for every story", () => {
  assert.equal(storywright(["update", "--all"]), 0, "exit code");
  assert.deepEqual(baselines(), [
    "basic-button--primary-chromium.png",
    "hooks-banner--default-chromium.png",
    "play-counter--clicked-three-times-chromium.png",
    "play-counter--initial-chromium.png",
    "play-counter--slow-play-chromium.png",
  ]);
  // The beforeScreenshot hook asserts the counter value of the Play stories,
  // so passing here also means the play functions had finished.
  const summary = readSummary();
  assert.equal(summary.failed, 0, "failed stories");
  assert.deepEqual(names(summary.entries), STORIES);
});

step("test passes against those baselines", () => {
  assert.equal(storywright(["test"]), 0, "exit code");
  const summary = readSummary();
  assert.equal(summary.total, STORIES.length, "total");
  assert.equal(summary.passed, STORIES.length, "passed");
  assert.ok(
    summary.entries.every((entry) => entry.type === "pass"),
    "every entry passes",
  );
});

step("failing stories are reported as errors, not as new stories", () => {
  const code = storywright(["test"], { STORYWRIGHT_INCLUDE_FAILURES: "1" });
  assert.equal(code, 1, "exit code: stories need a review");

  const summary = readSummary();
  assert.equal(summary.passed, STORIES.length, "the other stories still pass");
  const failures = summary.entries.filter((entry) => entry.type !== "pass");
  assert.deepEqual(names(failures), [
    "Failures/Broken: Play Throws",
    "Failures/Broken: Render Throws",
  ]);

  const byVariant = Object.fromEntries(failures.map((entry) => [entry.variant, entry]));
  assert.equal(byVariant["Play Throws"].type, "error");
  assert.match(byVariant["Play Throws"].error, /Play function failed/);
  assert.equal(byVariant["Render Throws"].type, "error");
  assert.match(byVariant["Render Throws"].error, /Story failed to render/);
  assert.match(byVariant["Render Throws"].error, /This story fails to render/);
  // Storybook's error screen must not be captured
  assert.ok(
    failures.every((entry) => entry.actual === ""),
    "no screenshot for a failed story",
  );
});

step("update does not turn failing stories into baselines", () => {
  const before = baselines();
  storywright(["update", "--all"], { STORYWRIGHT_INCLUDE_FAILURES: "1" });
  assert.deepEqual(baselines(), before);
});

console.log("\nAll end-to-end checks passed.");
