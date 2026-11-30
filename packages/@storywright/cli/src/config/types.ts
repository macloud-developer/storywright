import type { Page } from "@playwright/test";
import type { Notifier } from "../notifier/types.js";

export interface StorywrightConfig {
  storybook: StorybookConfig;
  browsers: BrowserName[];
  browserOptions: Record<string, BrowserOption>;
  screenshot: ScreenshotConfig;
  diffDetection: DiffDetectionConfig;
  storage: StorageConfig;
  report: ReportConfig;
  workers: number | "auto";
  retries: number;
  timeout: TimeoutConfig;
  include: string[];
  exclude: string[];
  hooks: HooksConfig;
  notifiers: Notifier[];
}

export type BrowserName = "chromium" | "firefox" | "webkit" | (string & {});

export type PlaywrightBrowserName = "chromium" | "firefox" | "webkit";

export const STANDARD_BROWSERS: ReadonlySet<string> = new Set<PlaywrightBrowserName>([
  "chromium",
  "firefox",
  "webkit",
]);

export interface BrowserOption {
  browserName?: PlaywrightBrowserName;
  viewport?: { width: number; height: number };
  deviceScaleFactor?: number;
  isMobile?: boolean;
  hasTouch?: boolean;
  userAgent?: string;
  exclude?: string[];
}

export interface StorybookConfig {
  staticDir: string;
  buildCommand: string;
  url?: string;
  compatibility: "auto" | "v8";
}

export interface ScreenshotConfig {
  fullPage: boolean;
  animations: "disabled" | "allow";
  threshold: number;
  maxDiffPixelRatio: number;
  freezeTime: string;
  timezone: string;
  locale: string;
  seed: number;
}

export interface DiffDetectionConfig {
  enabled: boolean;
  watchFiles: string[];
  baseBranch: string;
  baseBranchDiffDepth: number;
}

export interface StorageConfig {
  provider: "local" | "s3";
  branch: string;
  local: LocalStorageConfig;
  s3: S3StorageConfig;
}

export interface LocalStorageConfig {
  baselineDir: string;
}

export interface S3StorageConfig {
  bucket: string;
  prefix: string;
  region: string;
  compression: "zstd" | "gzip" | "none";
  /** Custom endpoint for S3-compatible storage (MinIO, Cloudflare R2, ...). */
  endpoint?: string;
  /** Use path-style URLs (`endpoint/bucket/key`). Required by MinIO. */
  forcePathStyle?: boolean;
  /**
   * Server-side encryption applied to uploads. `false` sends no encryption
   * header, for S3-compatible storage that rejects it. Default: `"AES256"`.
   */
  serverSideEncryption?: "AES256" | "aws:kms" | false;
  /** KMS key ID or ARN, used with `serverSideEncryption: "aws:kms"`. */
  kmsKeyId?: string;
}

export interface ReportConfig {
  outputDir: string;
  title: string;
  url?: string;
}

export interface TimeoutConfig {
  test: number;
  navigation: number;
  expect: number;
}

export interface StoryContext {
  id: string;
  title: string;
  name: string;
}

/**
 * Hooks run inside Playwright worker processes, which load them from the
 * config file. They must therefore be defined in `storywright.config.{ts,js,mjs}`;
 * hooks passed programmatically (e.g. to `createStorywright()`) cannot be used.
 */
export interface HooksConfig {
  /** Runs after the story has stabilized, right before the screenshot. */
  beforeScreenshot?: (page: Page, story: StoryContext) => Promise<void>;
  /** Runs after the screenshot, whether the comparison passed or failed. */
  afterScreenshot?: (page: Page, story: StoryContext) => Promise<void>;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
