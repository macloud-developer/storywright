import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import type { StorywrightConfig } from "../src/config/types.js";
import { runTests } from "../src/core/engine.js";

const download = vi.fn<() => Promise<void>>();

vi.mock("../src/storage/index.js", () => ({
  createStorageAdapter: () => Promise.resolve({ download, upload: vi.fn(), exists: vi.fn() }),
}));

describe("runTests — baseline download failure", () => {
  let cwd: string;

  beforeEach(() => {
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), "storywright-engine-"));
    fs.mkdirSync(path.join(cwd, "storybook-static"));
    fs.writeFileSync(
      path.join(cwd, "storybook-static", "index.json"),
      JSON.stringify({ v: 5, entries: {} }),
    );
    download.mockReset();
  });

  afterEach(() => {
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  // storybook.url skips the Storybook build
  const config: StorywrightConfig = {
    ...DEFAULT_CONFIG,
    storybook: { ...DEFAULT_CONFIG.storybook, url: "http://localhost:6006" },
    storage: { ...DEFAULT_CONFIG.storage, provider: "s3" },
  };

  it("aborts instead of running every story as 'new' when the download fails", async () => {
    download.mockRejectedValue(new Error("The security token included in the request is expired"));

    const run = runTests(config, { diffOnly: false }, cwd);

    await expect(run).rejects.toThrow("SW_E_BASELINE_DOWNLOAD_FAILED");
    await expect(run).rejects.toThrow("The security token included in the request is expired");
    // Aborted before any test file was generated
    expect(fs.existsSync(path.join(cwd, ".storywright", "tmp", "playwright.config.ts"))).toBe(
      false,
    );
  });

  it("also aborts a diff-only baseline update, which relies on the existing baselines", async () => {
    download.mockRejectedValue(new Error("network down"));

    await expect(runTests(config, { updateSnapshots: true, diffOnly: true }, cwd)).rejects.toThrow(
      "SW_E_BASELINE_DOWNLOAD_FAILED",
    );
  });
});
