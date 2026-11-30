import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type { DownloadOptions, StorageAdapter, UploadOptions } from "./types.js";

const execFileAsync = promisify(execFile);

export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly baselineDir: string) {}

  async download(options: DownloadOptions): Promise<void> {
    try {
      await fs.access(this.baselineDir);
    } catch {
      return;
    }
    await fs.cp(this.baselineDir, options.destDir, { recursive: true });
  }

  async upload(options: UploadOptions): Promise<void> {
    const resolvedSource = path.resolve(options.sourceDir);
    const resolvedDest = path.resolve(this.baselineDir);
    if (resolvedSource === resolvedDest) {
      return;
    }
    await fs.mkdir(this.baselineDir, { recursive: true });
    await fs.cp(options.sourceDir, this.baselineDir, { recursive: true });
  }

  async exists(_branch: string): Promise<boolean> {
    try {
      await fs.access(this.baselineDir);
      const entries = await fs.readdir(this.baselineDir);
      return entries.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Extract baselines from a git branch using `git ls-tree` + `git show`.
   * Binary-safe (PNG files) via `encoding: 'buffer'`.
   */
  async downloadFromGit(branch: string, destDir: string, cwd: string): Promise<void> {
    // Normalized so "./.storywright/baselines/" and ".storywright/baselines"
    // both match the paths git prints.
    const gitPath = path.posix
      .normalize(this.baselineDir.split(path.sep).join("/"))
      .replace(/\/+$/, "");

    let lsOutput: string;
    try {
      // Paths are printed relative to `cwd`. -z avoids quoting of non-ASCII
      // names (story titles are used as directory names).
      const result = await execFileAsync(
        "git",
        ["ls-tree", "-r", "--name-only", "-z", branch, "--", gitPath],
        { cwd, maxBuffer: 50 * 1024 * 1024 },
      );
      lsOutput = result.stdout;
    } catch (error) {
      throw new Error(
        `Failed to list baselines from git branch '${branch}': ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const files = lsOutput.split("\0").filter(Boolean);
    if (files.length === 0) {
      return;
    }

    await fs.mkdir(destDir, { recursive: true });

    for (const file of files) {
      let content: Buffer;
      try {
        // "./" makes the path relative to `cwd`; a bare "<rev>:<path>" is
        // resolved from the repository root and fails in a subdirectory.
        const result = await execFileAsync("git", ["show", `${branch}:./${file}`], {
          cwd,
          encoding: "buffer" as unknown as BufferEncoding,
          maxBuffer: 50 * 1024 * 1024,
        });
        content = result.stdout as unknown as Buffer;
      } catch (error) {
        throw new Error(
          `Failed to extract '${file}' from git branch '${branch}': ${error instanceof Error ? error.message : String(error)}`,
        );
      }

      const relativePath = path.posix.relative(gitPath, file);
      const destPath = path.join(destDir, ...relativePath.split("/"));
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.writeFile(destPath, content);
    }
  }
}
