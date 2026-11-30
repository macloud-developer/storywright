/// <reference types="node" />
import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const { version } = JSON.parse(readFileSync("./package.json", "utf-8"));

export default defineConfig({
  entry: {
    index: "src/index.ts",
    cli: "src/cli/index.ts",
    "playwright/reporter": "src/playwright/reporter.ts",
    "playwright/stabilize": "src/playwright/stabilize.ts",
    "playwright/hooks": "src/playwright/hooks.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  target: "node20",
  splitting: true,
  sourcemap: true,
  external: ["@playwright/test", "@storywright/storage-s3", "@storywright/notifier-github"],
  define: {
    __PKG_VERSION__: JSON.stringify(version),
  },
});
