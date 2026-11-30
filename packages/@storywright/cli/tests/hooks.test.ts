import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { loadHooks } from "../src/playwright/hooks.js";

describe("loadHooks", () => {
  let cwd: string;

  beforeEach(() => {
    // A fresh directory per test also keeps the per-directory cache out of the way
    cwd = fs.mkdtempSync(path.join(os.tmpdir(), "storywright-hooks-"));
  });

  afterEach(() => {
    fs.rmSync(cwd, { recursive: true, force: true });
  });

  const writeConfig = (source: string) =>
    fs.writeFileSync(path.join(cwd, "storywright.config.mjs"), source);

  it("returns the hook functions defined in the config file", async () => {
    writeConfig(`export default {
  hooks: {
    beforeScreenshot: async (page, story) => { page.calls.push("before:" + story.id); },
    afterScreenshot: async (page, story) => { page.calls.push("after:" + story.id); },
  },
};`);

    const hooks = await loadHooks(cwd);
    const page = { calls: [] as string[] };
    const story = { id: "button--primary", title: "Button", name: "Primary" };
    await hooks.beforeScreenshot?.(page as never, story);
    await hooks.afterScreenshot?.(page as never, story);

    expect(page.calls).toEqual(["before:button--primary", "after:button--primary"]);
  });

  it("accepts a config that defines only one hook", async () => {
    writeConfig("export default { hooks: { beforeScreenshot: async () => {} } };");

    const hooks = await loadHooks(cwd);

    expect(typeof hooks.beforeScreenshot).toBe("function");
    expect(hooks.afterScreenshot).toBeUndefined();
  });

  it("loads the config file once per directory", async () => {
    writeConfig("export default { hooks: { beforeScreenshot: async () => {} } };");

    expect(loadHooks(cwd)).toBe(loadHooks(cwd));
    await loadHooks(cwd);
  });

  it("rejects a hook that is not a function", async () => {
    writeConfig('export default { hooks: { beforeScreenshot: "dismiss-banner" } };');

    await expect(loadHooks(cwd)).rejects.toThrow("SW_E_INVALID_HOOK");
    await expect(loadHooks(cwd)).rejects.toThrow("hooks.beforeScreenshot must be a function");
  });

  it("explains that hooks must live in the config file when it defines none", async () => {
    writeConfig("export default { browsers: ['chromium'] };");

    await expect(loadHooks(cwd)).rejects.toThrow("SW_E_HOOKS_NOT_IN_CONFIG_FILE");
  });

  it("fails the same way when there is no config file at all", async () => {
    await expect(loadHooks(cwd)).rejects.toThrow("SW_E_HOOKS_NOT_IN_CONFIG_FILE");
  });
});
