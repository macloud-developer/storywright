import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { DEFAULT_CONFIG } from "../src/config/defaults.js";
import type { StorywrightConfig } from "../src/config/types.js";
import {
  detectStorybookVersion,
  discoverStories,
  isSupportedStorybook,
} from "../src/core/storybook.js";
import { logger } from "../src/utils/logger.js";

let tmpDir: string;

function makeConfig(overrides: Partial<StorywrightConfig["storybook"]> = {}): StorywrightConfig {
  return {
    ...DEFAULT_CONFIG,
    storybook: {
      ...DEFAULT_CONFIG.storybook,
      staticDir: path.join(tmpDir, "storybook-static"),
      ...overrides,
    },
  };
}

async function writeIndex(data: Record<string, unknown>): Promise<void> {
  const dir = path.join(tmpDir, "storybook-static");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "index.json"), JSON.stringify(data));
}

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "sw-test-"));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

describe("Storybook version compatibility", () => {
  it("should parse Storybook 8 index.json (v4)", async () => {
    await writeIndex({
      v: 4,
      entries: {
        "button--primary": {
          id: "button--primary",
          title: "Button",
          name: "Primary",
          importPath: "./src/Button.stories.ts",
          type: "story",
          tags: [],
        },
      },
    });
    const result = await discoverStories(makeConfig(), tmpDir);
    expect(result.v).toBe(4);
    expect(result.entries["button--primary"]).toBeDefined();
  });

  it("should parse Storybook 9/10 index.json (v5)", async () => {
    await writeIndex({
      v: 5,
      entries: {
        "card--default": {
          id: "card--default",
          title: "Card",
          name: "Default",
          importPath: "./src/Card.stories.ts",
          type: "story",
          tags: [],
        },
      },
    });
    const result = await discoverStories(makeConfig(), tmpDir);
    expect(result.v).toBe(5);
    expect(result.entries["card--default"]).toBeDefined();
  });

  it("should reject Storybook 7 index.json (v3 with stories key)", async () => {
    await writeIndex({
      v: 3,
      stories: {
        "button--primary": {
          id: "button--primary",
          title: "Button",
          name: "Primary",
          importPath: "./src/Button.stories.ts",
        },
      },
    });
    await expect(discoverStories(makeConfig(), tmpDir)).rejects.toThrow(
      "SW_E_STORYBOOK_UNSUPPORTED",
    );
  });

  it("should reject index.json without version field", async () => {
    await writeIndex({
      entries: {
        "button--primary": {
          id: "button--primary",
          title: "Button",
          name: "Primary",
          importPath: "./src/Button.stories.ts",
          type: "story",
        },
      },
    });
    await expect(discoverStories(makeConfig(), tmpDir)).rejects.toThrow(
      "SW_E_STORYBOOK_UNSUPPORTED",
    );
  });
});

describe("Storybook version requirement", () => {
  const staticDir = () => path.join(tmpDir, "storybook-static");

  const validIndex = {
    v: 5,
    entries: {
      "button--primary": {
        id: "button--primary",
        title: "Button",
        name: "Primary",
        importPath: "./src/Button.stories.ts",
        type: "story",
      },
    },
  };

  async function writeProject(data: unknown): Promise<void> {
    await fs.mkdir(staticDir(), { recursive: true });
    await fs.writeFile(path.join(staticDir(), "project.json"), JSON.stringify(data));
  }

  async function warningsFor(project?: unknown): Promise<string[]> {
    await writeIndex(validIndex);
    if (project !== undefined) await writeProject(project);
    const messages: string[] = [];
    const warn = vi.spyOn(logger, "warn").mockImplementation((message: unknown) => {
      messages.push(String(message));
    });
    try {
      await discoverStories(makeConfig(), tmpDir);
    } finally {
      warn.mockRestore();
    }
    return messages;
  }

  it("reads the version that storybook build records in project.json", async () => {
    await writeProject({ storybookVersion: "10.6.9", builder: "@storybook/builder-vite" });

    expect(await detectStorybookVersion(staticDir())).toBe("10.6.9");
  });

  it("returns undefined when the version cannot be determined", async () => {
    expect(await detectStorybookVersion(staticDir())).toBeUndefined();

    await writeProject({ builder: "@storybook/builder-vite" });
    expect(await detectStorybookVersion(staticDir())).toBeUndefined();

    await writeProject({ storybookVersion: 10 });
    expect(await detectStorybookVersion(staticDir())).toBeUndefined();
  });

  it("supports Storybook 10 and later, including prereleases", () => {
    expect(isSupportedStorybook("10.0.0")).toBe(true);
    expect(isSupportedStorybook("10.6.9")).toBe(true);
    expect(isSupportedStorybook("11.0.0-alpha.3")).toBe(true);
    expect(isSupportedStorybook("9.1.20")).toBe(false);
    expect(isSupportedStorybook("8.6.14")).toBe(false);
  });

  it("does not treat an unparseable version as unsupported", () => {
    expect(isSupportedStorybook("next")).toBe(true);
  });

  it("warns about Storybook 9 without blocking the run", async () => {
    const messages = await warningsFor({ storybookVersion: "9.1.20" });

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Storybook 9.1.20 detected");
    expect(messages[0]).toContain("Storybook 10 or later");
  });

  it("stays quiet for Storybook 10", async () => {
    expect(await warningsFor({ storybookVersion: "10.6.9" })).toEqual([]);
  });

  it("stays quiet when the version is unknown", async () => {
    expect(await warningsFor()).toEqual([]);
  });
});
