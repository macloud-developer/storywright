import { describe, expect, it } from "vite-plus/test";
import type { TestSummary } from "@storywright/cli";
import { buildCommentMarkdown, buildErrorMarkdown, MARKER } from "../src/markdown.js";

const baseSummary: TestSummary = {
  total: 10,
  passed: 10,
  failed: 0,
  skipped: 0,
  duration: 65000,
  timestamp: "2026-01-01T00:00:00Z",
  browsers: ["chromium"],
  entries: [],
};

const defaultOptions = {
  maxEntries: 10,
  collapseOnPass: true,
  deleteOnPass: false,
};

describe("buildCommentMarkdown", () => {
  it("should show 'All passed' for zero failures", () => {
    const md = buildCommentMarkdown(baseSummary, defaultOptions);
    expect(md).toContain("✅ **Status:** All passed");
    expect(md).toContain("| 📋 Total | 10 |");
    expect(md).toContain("| ✅ Passed | 10 |");
    expect(md).not.toContain("Failed");
    expect(md).not.toContain("Differences");
  });

  it("should show diff count for failures", () => {
    const summary: TestSummary = {
      ...baseSummary,
      passed: 7,
      failed: 3,
      entries: [
        {
          type: "diff",
          story: "Button",
          variant: "Primary",
          browser: "chromium",
          diffRatio: 0.025,
          expected: "",
          actual: "",
          diff: "",
        },
        {
          type: "diff",
          story: "Modal",
          variant: "Open",
          browser: "firefox",
          diffRatio: 0.08,
          expected: "",
          actual: "",
          diff: "",
        },
        {
          type: "new",
          story: "Card",
          variant: "Default",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
      ],
    };
    const md = buildCommentMarkdown(summary, defaultOptions);
    expect(md).toContain("🔴 **Status:** 3 visual diffs detected");
    expect(md).toContain("| ❌ Failed | 2 |");
    expect(md).toContain("### 🔍 Differences");
    expect(md).toContain("Button: Primary");
    expect(md).toContain("Modal: Open");
    expect(md).not.toContain("%");
  });

  it("should collapse entries beyond maxEntries", () => {
    const entries = Array.from({ length: 15 }, (_, i) => ({
      type: "diff" as const,
      story: `Story${i}`,
      variant: "Default",
      browser: "chromium",
      diffRatio: 0.01,
      expected: "",
      actual: "",
      diff: "",
    }));
    const summary: TestSummary = { ...baseSummary, failed: 15, passed: 0, total: 15, entries };
    const md = buildCommentMarkdown(summary, { ...defaultOptions, maxEntries: 5 });
    expect(md).toContain("<details>");
    expect(md).toContain("10 more");
    expect(md).toContain("</details>");
  });

  it("should include report URL when provided", () => {
    const md = buildCommentMarkdown(baseSummary, {
      ...defaultOptions,
      reportUrl: "https://cdn.example.com/report/index.html",
    });
    expect(md).toContain("🔗 [Open report](https://cdn.example.com/report/index.html)");
  });

  it("should not include report URL when not provided", () => {
    const md = buildCommentMarkdown(baseSummary, defaultOptions);
    expect(md).not.toContain("Open report");
  });

  it("should always include marker at the end", () => {
    const md = buildCommentMarkdown(baseSummary, defaultOptions);
    expect(md).toContain(MARKER);
    expect(md.trimEnd().endsWith(MARKER)).toBe(true);
  });

  it("should format duration correctly", () => {
    const md1 = buildCommentMarkdown({ ...baseSummary, duration: 45000 }, defaultOptions);
    expect(md1).toContain("45s");

    const md2 = buildCommentMarkdown({ ...baseSummary, duration: 125000 }, defaultOptions);
    expect(md2).toContain("2m 5s");

    const md3 = buildCommentMarkdown({ ...baseSummary, duration: 120000 }, defaultOptions);
    expect(md3).toContain("2m");
  });

  it("should collapse details when collapseOnPass is true and all passed", () => {
    const md = buildCommentMarkdown(baseSummary, { ...defaultOptions, collapseOnPass: true });
    expect(md).toContain("<details>");
    expect(md).toContain("<summary>Details</summary>");
    expect(md).toContain("</details>");
  });

  it("should not collapse when collapseOnPass is true but there are diffs", () => {
    const summary: TestSummary = {
      ...baseSummary,
      failed: 1,
      passed: 9,
      entries: [
        {
          type: "diff",
          story: "Button",
          variant: "Primary",
          browser: "chromium",
          diffRatio: 0.01,
          expected: "",
          actual: "",
          diff: "",
        },
      ],
    };
    const md = buildCommentMarkdown(summary, { ...defaultOptions, collapseOnPass: true });
    expect(md).not.toContain("<summary>Details</summary>");
  });

  it("should not collapse when collapseOnPass is false", () => {
    const md = buildCommentMarkdown(baseSummary, { ...defaultOptions, collapseOnPass: false });
    expect(md).not.toContain("<summary>Details</summary>");
  });

  it("should show new entries count", () => {
    const summary: TestSummary = {
      ...baseSummary,
      failed: 0,
      entries: [
        {
          type: "new",
          story: "NewStory",
          variant: "Default",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
      ],
    };
    const md = buildCommentMarkdown(summary, defaultOptions);
    expect(md).toContain("| ✨ New | 1 |");
    expect(md).toContain("🔴 **Status:** 1 visual diff detected");
  });

  it("should not show Failed row when there are only new entries", () => {
    const summary: TestSummary = {
      ...baseSummary,
      passed: 8,
      failed: 2,
      entries: [
        {
          type: "new",
          story: "NewA",
          variant: "Default",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
        {
          type: "new",
          story: "NewB",
          variant: "Default",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
      ],
    };
    const md = buildCommentMarkdown(summary, defaultOptions);
    expect(md).toContain("| ✨ New | 2 |");
    expect(md).not.toContain("❌ Failed");
  });

  it("should show Failed row with diff-only count when both new and diff entries exist", () => {
    const summary: TestSummary = {
      ...baseSummary,
      passed: 5,
      failed: 5,
      entries: [
        {
          type: "new",
          story: "NewStory",
          variant: "Default",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
        {
          type: "diff",
          story: "Button",
          variant: "Primary",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
        {
          type: "diff",
          story: "Button",
          variant: "Secondary",
          browser: "chromium",
          diffRatio: 0,
          expected: "",
          actual: "",
          diff: "",
        },
      ],
    };
    const md = buildCommentMarkdown(summary, defaultOptions);
    expect(md).toContain("| ✨ New | 1 |");
    // Failed shows only the 2 diff entries, not the 5 in summary.failed
    expect(md).toContain("| ❌ Failed | 2 |");
    expect(md).not.toContain("| ❌ Failed | 5 |");
  });
});

describe("buildCommentMarkdown — stories that could not be captured", () => {
  const errorEntry = (story: string): TestSummary["entries"][number] => ({
    type: "error",
    story,
    variant: "Default",
    browser: "chromium",
    diffRatio: 0,
    expected: "",
    actual: "",
    diff: "",
    error: "Test timeout of 30000ms exceeded.",
  });
  const diffEntry: TestSummary["entries"][number] = {
    type: "diff",
    story: "Button",
    variant: "Primary",
    browser: "chromium",
    diffRatio: 0.1,
    expected: "e.png",
    actual: "a.png",
    diff: "d.png",
  };

  it("reports errors on their own, not as visual diffs", () => {
    const md = buildCommentMarkdown(
      { ...baseSummary, passed: 9, failed: 1, entries: [errorEntry("Chart")] },
      defaultOptions,
    );
    expect(md).toContain("🔴 **Status:** 1 story failed to capture");
    expect(md).not.toContain("visual diff");
    expect(md).toContain("| 💥 Errors | 1 |");
    expect(md).toContain("### 💥 Errors");
    expect(md).toContain("| Chart: Default | chromium |");
    expect(md).not.toContain("Differences");
    // Not collapsed like an all-passed run
    expect(md).not.toContain("<summary>Details</summary>");
  });

  it("shows diffs and errors together", () => {
    const md = buildCommentMarkdown(
      {
        ...baseSummary,
        passed: 7,
        failed: 3,
        entries: [diffEntry, errorEntry("Chart"), errorEntry("Table")],
      },
      defaultOptions,
    );
    expect(md).toContain("🔴 **Status:** 1 visual diff detected, 2 stories failed to capture");
    expect(md).toContain("| ❌ Failed | 1 |");
    expect(md).toContain("| 💥 Errors | 2 |");
    expect(md.indexOf("### 🔍 Differences")).toBeLessThan(md.indexOf("### 💥 Errors"));
  });

  it("omits the error list when entries are disabled", () => {
    const md = buildCommentMarkdown(
      { ...baseSummary, passed: 9, failed: 1, entries: [errorEntry("Chart")] },
      { ...defaultOptions, maxEntries: 0 },
    );
    expect(md).toContain("> 1 errors omitted for brevity. See the report for details.");
    expect(md).not.toContain("### 💥 Errors");
  });
});

describe("buildErrorMarkdown", () => {
  it("should show execution error with exit code", () => {
    const md = buildErrorMarkdown(2);
    expect(md).toContain("💥 **Status:** Execution error (exit code 2)");
    expect(md).toContain("Test execution failed");
    expect(md).toContain(MARKER);
  });

  it("should include report URL when provided", () => {
    const md = buildErrorMarkdown(2, "https://example.com/report");
    expect(md).toContain("🔗 [Open report](https://example.com/report)");
  });

  it("should not include report URL when not provided", () => {
    const md = buildErrorMarkdown(2);
    expect(md).not.toContain("Open report");
  });

  it("should always include marker", () => {
    const md = buildErrorMarkdown(130);
    expect(md.trimEnd().endsWith(MARKER)).toBe(true);
  });
});
