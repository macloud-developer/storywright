import { defineCommand, runCommand } from "citty";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { EXIT_CODE, exitOnExecutionError } from "../src/cli/exit-codes.js";
import { mapExitCode } from "../src/core/engine.js";
import type { TestSummary } from "../src/core/types.js";
import { logger } from "../src/utils/logger.js";

describe("exitOnExecutionError", () => {
  class ExitCalled extends Error {
    constructor(public code: number | string | null | undefined) {
      super(`process.exit(${String(code)})`);
    }
  }

  let exit: { mock: { calls: unknown[][] } };
  let logError: { mock: { calls: unknown[][] } };

  beforeEach(() => {
    exit = vi.spyOn(process, "exit").mockImplementation((code) => {
      throw new ExitCalled(code);
    });
    logError = vi.spyOn(logger, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exits with 2, not citty's 1, when a command throws", async () => {
    const failure = new Error("Storybook build failed");
    const command = exitOnExecutionError(
      defineCommand({
        meta: { name: "test" },
        run() {
          throw failure;
        },
      }),
    );

    await expect(runCommand(command, { rawArgs: [] })).rejects.toMatchObject({ code: 2 });
    expect(logError.mock.calls).toEqual([[failure]]);
  });

  it("covers rejected async commands and nested sub commands", async () => {
    const main = exitOnExecutionError(
      defineCommand({
        meta: { name: "storywright" },
        subCommands: {
          notify: defineCommand({
            meta: { name: "notify" },
            subCommands: {
              github: defineCommand({
                meta: { name: "github" },
                async run() {
                  await Promise.resolve();
                  throw new Error("boom");
                },
              }),
            },
          }),
        },
      }),
    );

    await expect(runCommand(main, { rawArgs: ["notify", "github"] })).rejects.toMatchObject({
      code: EXIT_CODE.EXECUTION_ERROR,
    });
  });

  it("leaves successful commands and their arguments alone", async () => {
    const seen: string[] = [];
    const command = exitOnExecutionError(
      defineCommand({
        meta: { name: "test" },
        args: { filter: { type: "string" } },
        run({ args }) {
          seen.push(String(args.filter));
        },
      }),
    );

    await runCommand(command, { rawArgs: ["--filter", "Button/**"] });

    expect(seen).toEqual(["Button/**"]);
    expect(exit.mock.calls).toEqual([]);
  });

  it("does not modify the original command", () => {
    const original = defineCommand({ meta: { name: "test" }, run() {} });
    const run = original.run;

    exitOnExecutionError(original);

    expect(original.run).toBe(run);
  });
});

describe("mapExitCode", () => {
  const summary = (overrides: Partial<TestSummary>): TestSummary => ({
    total: 10,
    passed: 10,
    failed: 0,
    skipped: 0,
    duration: 1000,
    timestamp: "2024-01-01T00:00:00Z",
    browsers: ["chromium"],
    entries: [],
    ...overrides,
  });

  it("0 when everything passed", () => {
    expect(mapExitCode(0, summary({}))).toBe(0);
  });

  it("1 when stories need a review", () => {
    expect(mapExitCode(1, summary({ passed: 8, failed: 2 }))).toBe(1);
  });

  it("2 when Playwright failed although no story did", () => {
    // Used to be reported as success
    expect(mapExitCode(1, summary({}))).toBe(2);
    expect(mapExitCode(1, summary({ total: 0, passed: 0 }))).toBe(2);
  });

  it("2 when Playwright failed before writing a summary", () => {
    expect(mapExitCode(1)).toBe(2);
  });

  it("0 when nothing ran and Playwright succeeded", () => {
    expect(mapExitCode(0)).toBe(0);
  });

  it("130 when interrupted, whatever the summary says", () => {
    expect(mapExitCode(130, summary({ passed: 8, failed: 2 }))).toBe(130);
    expect(mapExitCode(143)).toBe(130);
  });
});
