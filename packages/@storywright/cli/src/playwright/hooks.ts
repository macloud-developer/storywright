import { loadUserConfig } from "../config/index.js";
import type { HooksConfig } from "../config/types.js";

export type { HooksConfig, StoryContext } from "../config/types.js";

const HOOK_NAMES = ["beforeScreenshot", "afterScreenshot"] as const;

const cache = new Map<string, Promise<HooksConfig>>();

/**
 * Load the `hooks` of the project's storywright config file.
 *
 * Tests run in Playwright worker processes, and functions cannot be passed to
 * them from the CLI process, so each worker loads the config file itself. The
 * result is cached per worker.
 *
 * The generated test only calls this when the resolved config has hooks, so
 * finding none means they were passed programmatically (e.g. to
 * `createStorywright()`), where the workers cannot see them.
 */
export function loadHooks(cwd: string = process.cwd()): Promise<HooksConfig> {
  let hooks = cache.get(cwd);
  if (!hooks) {
    hooks = readHooks(cwd);
    cache.set(cwd, hooks);
  }
  return hooks;
}

async function readHooks(cwd: string): Promise<HooksConfig> {
  const userConfig = await loadUserConfig(cwd);
  const raw: Record<string, unknown> = { ...userConfig?.hooks };
  const hooks: HooksConfig = {};

  for (const name of HOOK_NAMES) {
    const hook = raw[name];
    if (hook === undefined) continue;
    if (typeof hook !== "function") {
      throw new Error(
        `hooks.${name} must be a function, got ${typeof hook}.\n\nError code: SW_E_INVALID_HOOK`,
      );
    }
    hooks[name] = hook as NonNullable<HooksConfig[typeof name]>;
  }

  if (!hooks.beforeScreenshot && !hooks.afterScreenshot) {
    throw new Error(
      `No hooks found in the storywright config file in '${cwd}'.\nHooks run in Playwright worker processes, so they must be defined in storywright.config.{ts,js,mjs}; hooks passed programmatically cannot be used.\n\nError code: SW_E_HOOKS_NOT_IN_CONFIG_FILE`,
    );
  }

  return hooks;
}
