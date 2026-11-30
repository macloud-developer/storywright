import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { LocalStorageAdapter } from "../src/storage/local.js";
import { type TempRepo, createTempRepo } from "./helpers/git-repo.js";

describe("LocalStorageAdapter.downloadFromGit", () => {
  let repo: TempRepo;

  beforeEach(() => {
    repo = createTempRepo();
  });

  afterEach(() => {
    repo.cleanup();
  });

  function listFiles(dir: string): string[] {
    return (fs.readdirSync(dir, { recursive: true }) as string[])
      .filter((entry) => fs.statSync(path.join(dir, entry)).isFile())
      .map((entry) => entry.split(path.sep).join("/"))
      .sort();
  }

  it("extracts baselines when the project is at the repository root", async () => {
    repo.write(".storywright/baselines/Button/button--primary-chromium.png", "png-a");
    repo.commitAll("baselines");

    const destDir = path.join(repo.root, "out");
    await new LocalStorageAdapter(".storywright/baselines").downloadFromGit(
      "main",
      destDir,
      repo.root,
    );

    expect(listFiles(destDir)).toEqual(["Button/button--primary-chromium.png"]);
    expect(
      fs.readFileSync(path.join(destDir, "Button/button--primary-chromium.png"), "utf-8"),
    ).toBe("png-a");
  });

  it("extracts baselines when the project is in a subdirectory of the repository", async () => {
    repo.write("packages/app/.storywright/baselines/Button/button--primary-chromium.png", "png-a");
    repo.write("packages/other/.storywright/baselines/Other/other-chromium.png", "png-other");
    repo.commitAll("baselines");

    const cwd = path.join(repo.root, "packages/app");
    const destDir = path.join(repo.root, "out");
    await new LocalStorageAdapter(".storywright/baselines").downloadFromGit("main", destDir, cwd);

    expect(listFiles(destDir)).toEqual(["Button/button--primary-chromium.png"]);
  });

  it("extracts baselines stored under non-ASCII directory names", async () => {
    repo.write(".storywright/baselines/ボタン/button--primary-chromium.png", "png-ja");
    repo.commitAll("baselines");

    const destDir = path.join(repo.root, "out");
    await new LocalStorageAdapter(".storywright/baselines").downloadFromGit(
      "main",
      destDir,
      repo.root,
    );

    expect(listFiles(destDir)).toEqual(["ボタン/button--primary-chromium.png"]);
  });

  it("accepts a baselineDir written with a leading ./ and a trailing slash", async () => {
    repo.write(".storywright/baselines/Button/button--primary-chromium.png", "png-a");
    repo.commitAll("baselines");

    const destDir = path.join(repo.root, "out");
    await new LocalStorageAdapter("./.storywright/baselines/").downloadFromGit(
      "main",
      destDir,
      repo.root,
    );

    expect(listFiles(destDir)).toEqual(["Button/button--primary-chromium.png"]);
  });

  it("does nothing when the branch has no baselines", async () => {
    repo.write("README.md", "hello");
    repo.commitAll("init");

    const destDir = path.join(repo.root, "out");
    await new LocalStorageAdapter(".storywright/baselines").downloadFromGit(
      "main",
      destDir,
      repo.root,
    );

    expect(fs.existsSync(destDir)).toBe(false);
  });
});
