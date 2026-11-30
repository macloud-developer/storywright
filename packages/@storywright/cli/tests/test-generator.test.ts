import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import { generateTestFile } from "../src/playwright/test-generator.js";

const baseOptions = {
  targetStoriesPath: "/tmp/test/stories.json",
};

describe("generateTestFile", () => {
  it("should pass testInfo as second parameter to each test", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("async ({ page }, testInfo) =>");
  });

  it("should wrap toHaveScreenshot in try-catch", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("try {");
    expect(result).toContain("} catch (error) {");
  });

  it("should capture screenshot on failure when no actual attachment exists", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("testInfo.attachments.some(a => a.name.includes('-actual'))");
    expect(result).toContain("page.screenshot(");
    expect(result).toContain("testInfo.attach(");
  });

  it("should attach the fallback screenshot by file path, not an in-memory body", () => {
    // Playwright keeps body-only attachments in memory without a `path`, and the
    // reporter only copies attachments that expose a `path`. The fallback must
    // write to disk and attach via `path` so new-story images reach the report.
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("testInfo.outputPath(`${story.id}-actual.png`)");
    expect(result).toContain("page.screenshot({ path: actualPath");
    expect(result).toContain("testInfo.attach(`${story.id}-actual`, { path: actualPath");
    expect(result).not.toContain("body: screenshot");
  });

  it("should rethrow the original error", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("throw error;");
  });

  it("should use fullPage setting from config in fallback screenshot", () => {
    const config = { ...DEFAULT_CONFIG.screenshot, fullPage: false };
    const result = generateTestFile(config, baseOptions);
    // Both toHaveScreenshot and fallback page.screenshot should use the config value
    expect(result).toContain("fullPage: false");
  });

  it("should use story id in the attachment name with -actual suffix", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toMatch(/testInfo\.attach\(`\$\{story\.id\}-actual`/);
  });

  it("should include stabilize and navigation setup", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).toContain("initPage(page, stabilizeOptions)");
    expect(result).toContain("stabilizePage(page, stabilizeOptions)");
    expect(result).toContain("/iframe.html?id=");
  });
});

describe("generateTestFile — hooks", () => {
  const withHooks = { ...baseOptions, hooksConfigRoot: "/repo/my app" };

  it("does not touch hooks when the config defines none", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, baseOptions);
    expect(result).not.toContain("loadHooks");
    expect(result).not.toContain("hooks.");
    expect(result).not.toContain("storyContext");
  });

  it("loads the hooks from the config directory in the worker", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, withHooks);
    expect(result).toContain("import { loadHooks } from '@storywright/cli/playwright/hooks';");
    expect(result).toContain('const hooks = await loadHooks("/repo/my app");');
    expect(result).toContain(
      "const storyContext = { id: story.id, title: story.title, name: story.name };",
    );
  });

  it("runs beforeScreenshot after stabilization and before the screenshot", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, withHooks);
    const stabilize = result.indexOf("await stabilizePage(");
    const before = result.indexOf("await hooks.beforeScreenshot?.(page, storyContext);");
    const screenshot = result.indexOf("toHaveScreenshot(");
    expect(stabilize).toBeGreaterThan(-1);
    expect(before).toBeGreaterThan(stabilize);
    expect(screenshot).toBeGreaterThan(before);
  });

  it("runs afterScreenshot on both the success and the failure path", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, withHooks);
    const calls = result.split("await hooks.afterScreenshot?.(page, storyContext);").length - 1;
    expect(calls).toBe(2);
    // On failure the hook runs before the original error is rethrown, and its
    // own error is only logged so it cannot replace the screenshot failure.
    const failureCall = result.indexOf("await hooks.afterScreenshot?.(page, storyContext);");
    const warn = result.indexOf("afterScreenshot hook failed");
    const rethrow = result.indexOf("throw error;");
    expect(failureCall).toBeLessThan(warn);
    expect(warn).toBeLessThan(rethrow);
  });

  it("escapes the config directory as a string literal", () => {
    const result = generateTestFile(DEFAULT_CONFIG.screenshot, {
      ...baseOptions,
      hooksConfigRoot: `C:\\Users\\o'brien\\app "x"`,
    });
    expect(result).toContain(`loadHooks(${JSON.stringify(`C:\\Users\\o'brien\\app "x"`)});`);
  });

  it.each([
    ["without hooks", baseOptions],
    ["with hooks", withHooks],
  ])("generates syntactically valid code %s", (_label, options) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "storywright-gen-"));
    try {
      const file = path.join(dir, "generated.mjs");
      fs.writeFileSync(file, generateTestFile(DEFAULT_CONFIG.screenshot, options));
      execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
