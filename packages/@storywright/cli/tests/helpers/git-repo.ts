import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface TempRepo {
  root: string;
  git(...args: string[]): string;
  write(relativePath: string, content: string): void;
  commitAll(message: string): void;
  cleanup(): void;
}

/** Create a throwaway git repository on branch `main` for integration tests. */
export function createTempRepo(): TempRepo {
  // realpath: os.tmpdir() is a symlink on macOS, which would confuse path comparisons
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "storywright-test-")));

  const git = (...args: string[]): string =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=test",
        "-c",
        "user.email=test@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd: root, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] },
    );

  git("init", "--quiet", "--initial-branch=main");

  return {
    root,
    git,
    write(relativePath, content) {
      const fullPath = path.join(root, relativePath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content);
    },
    commitAll(message) {
      git("add", "--all");
      git("commit", "--quiet", "--message", message);
    },
    cleanup() {
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}
