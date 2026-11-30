import type { ScreenshotConfig } from "../config/types.js";

export function generateTestFile(
  config: ScreenshotConfig,
  options: {
    targetStoriesPath: string;
    /**
     * Set when the config defines hooks: the directory of the storywright
     * config file, which each Playwright worker loads to get the hook functions.
     */
    hooksConfigRoot?: string;
  },
): string {
  const disableAnimations = config.animations === "disabled";
  const withHooks = options.hooksConfigRoot !== undefined;

  const hooksImport = withHooks
    ? "import { loadHooks } from '@storywright/cli/playwright/hooks';\n"
    : "";
  const hooksSetup = withHooks
    ? `\t\t\tconst storyContext = { id: story.id, title: story.title, name: story.name };
\t\t\tconst hooks = await loadHooks(${JSON.stringify(options.hooksConfigRoot)});

`
    : "";
  const beforeHook = withHooks
    ? `
\t\t\tawait hooks.beforeScreenshot?.(page, storyContext);
`
    : "";
  // On failure the hook still runs (it may clean up), but its own error must
  // not replace the screenshot failure being reported.
  const afterHookOnFailure = withHooks
    ? `\t\t\t\ttry {
\t\t\t\t\tawait hooks.afterScreenshot?.(page, storyContext);
\t\t\t\t} catch (hookError) {
\t\t\t\t\tconsole.warn('[storywright] afterScreenshot hook failed:', hookError);
\t\t\t\t}
`
    : "";
  const afterHook = withHooks
    ? `
\t\t\tawait hooks.afterScreenshot?.(page, storyContext);
`
    : "";

  return `import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { initPage, stabilizePage } from '@storywright/cli/playwright/stabilize';
${hooksImport}
const targetList = JSON.parse(
\treadFileSync('${escapeBackslash(options.targetStoriesPath)}', 'utf-8'),
);

const stabilizeOptions = {
\tfreezeTime: '${config.freezeTime}',
\tseed: ${config.seed},
\tdisableAnimations: ${disableAnimations},
};

test.describe.parallel('visual regression testing', () => {
\tif (Object.keys(targetList.entries).length === 0) {
\t\ttest('no stories to test', () => {
\t\t\texpect(true).toBeTruthy();
\t\t});
\t}

\tfor (const story of Object.values(targetList.entries)) {
\t\ttest(\`\${story.title}: \${story.name}\`, async ({ page }, testInfo) => {
${hooksSetup}\t\t\tawait initPage(page, stabilizeOptions);

\t\t\tawait page.goto(\`/iframe.html?id=\${story.id}\`, {
\t\t\t\twaitUntil: 'domcontentloaded',
\t\t\t});

\t\t\tawait stabilizePage(page, stabilizeOptions);
${beforeHook}
\t\t\ttry {
\t\t\t\tawait expect(page).toHaveScreenshot(
\t\t\t\t\t[story.title, \`\${story.id}.png\`],
\t\t\t\t\t{
\t\t\t\t\t\tanimations: '${config.animations}',
\t\t\t\t\t\tfullPage: ${config.fullPage},
\t\t\t\t\t\tthreshold: ${config.threshold},
\t\t\t\t\t\tmaxDiffPixelRatio: ${config.maxDiffPixelRatio},
\t\t\t\t\t},
\t\t\t\t);
\t\t\t} catch (error) {
\t\t\t\t// When baseline is missing, Playwright skips screenshot capture entirely.
\t\t\t\t// Capture one here so the report can show what the new story looks like.
\t\t\t\t// Attach via a file path, not a body buffer: Playwright keeps body-only
\t\t\t\t// attachments in memory without a \`path\`, and the reporter only copies
\t\t\t\t// attachments that expose a \`path\`. Writing to disk first guarantees the
\t\t\t\t// new-story actual image reaches the report.
\t\t\t\tif (!testInfo.attachments.some(a => a.name.includes('-actual'))) {
\t\t\t\t\ttry {
\t\t\t\t\t\tconst actualPath = testInfo.outputPath(\`\${story.id}-actual.png\`);
\t\t\t\t\t\tawait page.screenshot({ path: actualPath, fullPage: ${config.fullPage} });
\t\t\t\t\t\tawait testInfo.attach(\`\${story.id}-actual\`, { path: actualPath, contentType: 'image/png' });
\t\t\t\t\t} catch {
\t\t\t\t\t\t// ignore — best effort
\t\t\t\t\t}
\t\t\t\t}
${afterHookOnFailure}\t\t\t\tthrow error;
\t\t\t}
${afterHook}\t\t});
\t}
});
`;
}

function escapeBackslash(str: string): string {
  return str.replace(/\\/g, "/");
}
