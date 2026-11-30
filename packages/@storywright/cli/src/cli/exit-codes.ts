import type { CommandDef } from "citty";
import { logger } from "../utils/logger.js";

/** Exit codes, as documented in the README. */
export const EXIT_CODE = {
  /** Finished, nothing to review. */
  SUCCESS: 0,
  /** Finished, some stories need a review (diff, new or error). */
  DIFF: 1,
  /** The run itself failed: no reliable result. */
  EXECUTION_ERROR: 2,
  INTERRUPTED: 130,
} as const;

/**
 * Make a command exit with EXECUTION_ERROR when it throws. Without this the
 * error reaches citty, which exits with 1, the code that means "visual diffs
 * found". Sub commands are wrapped recursively.
 */
// oxlint-disable-next-line typescript/no-explicit-any -- matches citty's own sub command type
export function exitOnExecutionError<T extends CommandDef<any>>(command: T): T {
  const wrapped: T = { ...command };

  const run = command.run;
  if (run) {
    wrapped.run = async (context) => {
      try {
        // oxlint-disable-next-line typescript/no-unsafe-return -- citty types the result as any
        return await run(context);
      } catch (error) {
        logger.error(error);
        process.exit(EXIT_CODE.EXECUTION_ERROR);
      }
    };
  }

  const subCommands = command.subCommands;
  if (subCommands && typeof subCommands === "object" && !(subCommands instanceof Promise)) {
    const wrappedSubCommands: Record<string, unknown> = {};
    for (const [name, subCommand] of Object.entries(subCommands)) {
      wrappedSubCommands[name] = isCommandObject(subCommand)
        ? exitOnExecutionError(subCommand)
        : subCommand;
    }
    wrapped.subCommands = wrappedSubCommands as T["subCommands"];
  }

  return wrapped;
}

// oxlint-disable-next-line typescript/no-explicit-any -- matches citty's own sub command type
function isCommandObject(value: unknown): value is CommandDef<any> {
  return typeof value === "object" && value !== null && !(value instanceof Promise);
}
