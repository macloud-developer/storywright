import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import type { DiffDetectionConfig } from "../src/config/types.js";
import type { StatsIndex, StoryIndex } from "../src/core/types.js";
import {
  parseChangedFiles,
  resolveAffectedStories,
  toProjectRelativePath,
} from "../src/resolver/index.js";
import { type TempRepo, createTempRepo } from "./helpers/git-repo.js";

const stories: StoryIndex = {
  v: 5,
  entries: {
    "button--primary": {
      id: "button--primary",
      title: "Button",
      name: "Primary",
      importPath: "./src/Button.stories.ts",
      type: "story",
    },
    "card--default": {
      id: "card--default",
      title: "Card",
      name: "Default",
      importPath: "./src/Card.stories.ts",
      type: "story",
    },
    "shared--default": {
      id: "shared--default",
      title: "Shared",
      name: "Default",
      importPath: "./src/Shared.stories.ts",
      type: "story",
    },
  },
};

const stats: StatsIndex = {
  modules: [
    {
      id: "./src/Button.tsx",
      name: "./src/Button.tsx",
      reasons: [{ moduleName: "./src/Button.stories.ts" }],
    },
    {
      id: "./src/Card.tsx",
      name: "./src/Card.tsx",
      reasons: [{ moduleName: "./src/Card.stories.ts" }],
    },
    // A module outside the project directory, as bundlers name it
    {
      id: "../ui/tokens.ts",
      name: "../ui/tokens.ts",
      reasons: [{ moduleName: "./src/Shared.stories.ts" }],
    },
    { id: "./src/Button.stories.ts", name: "./src/Button.stories.ts", reasons: [] },
    { id: "./src/Card.stories.ts", name: "./src/Card.stories.ts", reasons: [] },
    { id: "./src/Shared.stories.ts", name: "./src/Shared.stories.ts", reasons: [] },
  ],
};

const config: DiffDetectionConfig = {
  enabled: true,
  watchFiles: ["package.json", ".storybook/**/*"],
  baseBranch: "main",
  baseBranchDiffDepth: 1,
};

/** Lay out a Storybook project under `projectDir` ("" = repository root) and commit it on main. */
function seedProject(repo: TempRepo, projectDir: string): void {
  const p = (file: string) => path.posix.join(projectDir, file);
  repo.write(p("src/Button.tsx"), "button v1");
  repo.write(p("src/Button.stories.ts"), "button stories");
  repo.write(p("src/Card.tsx"), "card v1");
  repo.write(p("src/Card.stories.ts"), "card stories");
  repo.write(p("src/Shared.stories.ts"), "shared stories");
  repo.write(p(".storybook/main.ts"), "main v1");
  repo.write(p("storybook-static/preview-stats.json"), JSON.stringify(stats));
  repo.write("packages/ui/tokens.ts", "tokens v1");
  repo.write("package.json", "{}");
  repo.commitAll("init");
  repo.git("switch", "--quiet", "--create", "feature");
}

function resolve(repo: TempRepo, projectDir: string) {
  const cwd = path.join(repo.root, projectDir);
  return resolveAffectedStories(stories, config, path.join(cwd, "storybook-static"), cwd);
}

describe("parseChangedFiles", () => {
  it("splits NUL-separated output and drops the trailing empty entry", () => {
    expect(parseChangedFiles("src/a.ts\0src/日本語.ts\0")).toEqual(["src/a.ts", "src/日本語.ts"]);
    expect(parseChangedFiles("")).toEqual([]);
  });
});

describe("toProjectRelativePath", () => {
  it("returns the path unchanged at the repository root", () => {
    expect(toProjectRelativePath("src/Button.tsx", "")).toBe("src/Button.tsx");
  });

  it("strips the project prefix for files inside the project", () => {
    expect(toProjectRelativePath("packages/app/src/Button.tsx", "packages/app/")).toBe(
      "src/Button.tsx",
    );
  });

  it("uses ../ for files outside the project", () => {
    expect(toProjectRelativePath("packages/ui/tokens.ts", "packages/app/")).toBe("../ui/tokens.ts");
  });
});

describe("resolveAffectedStories (real git repository)", () => {
  let repo: TempRepo;

  beforeEach(() => {
    repo = createTempRepo();
  });

  afterEach(() => {
    repo.cleanup();
  });

  it("selects only the stories affected by a changed component", async () => {
    seedProject(repo, "");
    repo.write("src/Button.tsx", "button v2");
    repo.commitAll("change button");

    const result = await resolve(repo, "");
    expect(result.allStories).toBe(false);
    expect(Object.keys(result.targetStories.entries)).toEqual(["button--primary"]);
  });

  it("detects a renamed component through its old path", async () => {
    seedProject(repo, "");
    // Content is unchanged, so git reports this as a pure rename
    repo.git("mv", "src/Button.tsx", "src/BaseButton.tsx");
    repo.commitAll("rename button");

    const result = await resolve(repo, "");
    expect(result.allStories).toBe(false);
    expect(Object.keys(result.targetStories.entries)).toEqual(["button--primary"]);
  });

  it("detects a story file renamed onto an indexed path", async () => {
    seedProject(repo, "");
    repo.git("mv", "src/Card.stories.ts", "src/Old.stories.ts");
    repo.commitAll("move away");
    repo.git("switch", "--quiet", "--create", "feature2");
    repo.git("mv", "src/Old.stories.ts", "src/Card.stories.ts");
    repo.commitAll("move back");

    const cwd = repo.root;
    const result = await resolveAffectedStories(
      stories,
      { ...config, baseBranch: "feature" },
      path.join(cwd, "storybook-static"),
      cwd,
    );
    expect(Object.keys(result.targetStories.entries)).toEqual(["card--default"]);
  });

  it("resolves stories when the project is in a subdirectory of the repository", async () => {
    seedProject(repo, "packages/app");
    repo.write("packages/app/src/Button.tsx", "button v2");
    repo.write("packages/app/src/Card.stories.ts", "card stories v2");
    repo.commitAll("change in subdirectory");

    const result = await resolve(repo, "packages/app");
    expect(result.allStories).toBe(false);
    expect(Object.keys(result.targetStories.entries).sort()).toEqual([
      "button--primary",
      "card--default",
    ]);
  });

  it("resolves stories that depend on a changed file outside the project directory", async () => {
    seedProject(repo, "packages/app");
    repo.write("packages/ui/tokens.ts", "tokens v2");
    repo.commitAll("change shared package");

    const result = await resolve(repo, "packages/app");
    expect(Object.keys(result.targetStories.entries)).toEqual(["shared--default"]);
  });

  it("matches project-relative watchFiles in a subdirectory project", async () => {
    seedProject(repo, "packages/app");
    repo.write("packages/app/.storybook/main.ts", "main v2");
    repo.commitAll("change storybook config");

    const result = await resolve(repo, "packages/app");
    expect(result.allStories).toBe(true);
  });

  it("matches repository-root watchFiles from a subdirectory project", async () => {
    seedProject(repo, "packages/app");
    repo.write("package.json", '{"private":true}');
    repo.commitAll("change root package.json");

    const result = await resolve(repo, "packages/app");
    expect(result.allStories).toBe(true);
  });
});
