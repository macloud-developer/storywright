import fs from "node:fs/promises";
import path from "node:path";
import picomatch from "picomatch";
import type { StorywrightConfig } from "../config/types.js";
import { logger } from "../utils/logger.js";
import { exec } from "../utils/process.js";
import type { Story, StoryIndex } from "./types.js";

export async function buildStorybook(config: StorywrightConfig, cwd: string): Promise<void> {
  if (config.storybook.url) {
    logger.info("Using running Storybook at", config.storybook.url);
    return;
  }

  const staticDir = path.resolve(cwd, config.storybook.staticDir);
  try {
    await fs.access(path.join(staticDir, "index.json"));
    logger.info("Storybook already built at", staticDir);
    return;
  } catch {
    // need to build
  }

  logger.start("Building Storybook...");
  const [command, ...args] = config.storybook.buildCommand.split(" ");
  const result = await exec(command, args, { cwd });
  if (result.exitCode !== 0) {
    throw new Error(
      `Storybook build failed (exit code ${result.exitCode}):\n${result.stderr}\n\nError code: SW_E_STORYBOOK_BUILD_FAILED`,
    );
  }
  logger.success("Storybook built");
}

export async function discoverStories(config: StorywrightConfig, cwd: string): Promise<StoryIndex> {
  const staticDir = path.resolve(cwd, config.storybook.staticDir);
  const indexPath = path.join(staticDir, "index.json");

  try {
    await fs.access(indexPath);
  } catch {
    throw new Error(
      `Storybook build directory not found at '${config.storybook.staticDir}/'\n\n  Run one of the following:\n    $ npx storybook build --stats-json\n    $ npx storywright test --storybook-url http://localhost:6006\n\n  Error code: SW_E_STORYBOOK_DIR_NOT_FOUND`,
    );
  }

  const raw = JSON.parse(await fs.readFile(indexPath, "utf-8"));
  const indexJson = normalizeStoryIndex(raw);

  // Version check
  if (indexJson.v < 4) {
    throw new Error(
      `Storybook 7.x or earlier is not supported. Storywright requires Storybook ${MIN_STORYBOOK_MAJOR} or later.\n\nError code: SW_E_STORYBOOK_UNSUPPORTED`,
    );
  }

  const storybookVersion = await detectStorybookVersion(staticDir);
  if (storybookVersion && !isSupportedStorybook(storybookVersion)) {
    logger.warn(
      `Storybook ${storybookVersion} detected. Storywright supports Storybook ${MIN_STORYBOOK_MAJOR} or later; older versions are not tested and may not work.`,
    );
  }

  return indexJson;
}

/** Oldest Storybook major version that Storywright is tested against. */
export const MIN_STORYBOOK_MAJOR = 10;

/**
 * Storybook version that produced a static build, read from the
 * `project.json` that `storybook build` writes. Returns `undefined` when it
 * cannot be determined (no file, or a build that does not record it); the
 * index format alone does not tell Storybook 8, 9 and 10 apart.
 */
export async function detectStorybookVersion(staticDir: string): Promise<string | undefined> {
  try {
    const project: unknown = JSON.parse(
      await fs.readFile(path.join(staticDir, "project.json"), "utf-8"),
    );
    if (project && typeof project === "object" && "storybookVersion" in project) {
      const { storybookVersion } = project;
      return typeof storybookVersion === "string" ? storybookVersion : undefined;
    }
  } catch {
    // not a static build, or project.json was not written
  }
  return undefined;
}

export function isSupportedStorybook(version: string): boolean {
  const major = Number.parseInt(version, 10);
  // A version that cannot be parsed is not treated as unsupported
  return Number.isNaN(major) || major >= MIN_STORYBOOK_MAJOR;
}

/**
 * Parse Storybook index.json.
 */
function normalizeStoryIndex(raw: Record<string, unknown>): StoryIndex {
  const version = typeof raw.v === "number" ? raw.v : 0;
  const entries = (raw.entries ?? {}) as Record<string, Story>;

  return { v: version, entries };
}

export function filterStories(storyIndex: StoryIndex, config: StorywrightConfig): StoryIndex {
  const entries: Record<string, Story> = {};
  const includeMatchers = config.include.map((p) => picomatch(p));
  const excludeMatchers = config.exclude.map((p) => picomatch(p));

  for (const [id, story] of Object.entries(storyIndex.entries)) {
    // Skip docs entries
    if (story.type === "docs") continue;
    if (story.name === "Docs") continue;

    const fullName = `${story.title}/${story.name}`;

    // Check include patterns
    const isIncluded = includeMatchers.some((m) => m(fullName));
    if (!isIncluded) continue;

    // Check exclude patterns
    const isExcluded = excludeMatchers.some((m) => m(fullName));
    if (isExcluded) continue;

    entries[id] = story;
  }

  return { ...storyIndex, entries };
}

export function excludeStoriesForBrowser(
  storyIndex: StoryIndex,
  excludePatterns: string[],
): StoryIndex {
  if (excludePatterns.length === 0) {
    return storyIndex;
  }

  const excludeMatchers = excludePatterns.map((p) => picomatch(p));
  const entries: Record<string, Story> = {};

  for (const [id, story] of Object.entries(storyIndex.entries)) {
    const fullName = `${story.title}/${story.name}`;
    const isExcluded = excludeMatchers.some((m) => m(fullName));
    if (!isExcluded) {
      entries[id] = story;
    }
  }

  return { ...storyIndex, entries };
}
