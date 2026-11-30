export interface ReportSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  timestamp: string;
  browsers: string[];
  entries: TestEntry[];
}

export interface TestEntry {
  type: "diff" | "new" | "pass" | "error";
  story: string;
  variant: string;
  browser: string;
  diffRatio: number;
  expected: string;
  actual: string;
  diff: string;
  /** Failure message. Only set when `type` is `error`. */
  error?: string;
}

export type TypeFilter = "all" | "diff" | "new" | "pass" | "error";

export type ImageTab = "expected" | "actual" | "diff" | "slide";

export function entryKey(f: TestEntry): string {
  return `${f.story}::${f.variant}::${f.browser}`;
}
