import { defineConfig } from "@storywright/cli";

// `Failures/**` stories fail on purpose. Set STORYWRIGHT_INCLUDE_FAILURES=1
// (the `vrt:failures` script) to see how Storywright reports them.
const includeFailures = !!process.env.STORYWRIGHT_INCLUDE_FAILURES;

export default defineConfig({
  exclude: includeFailures ? [] : ["Failures/**"],

  hooks: {
    beforeScreenshot: async (page) => {
      await page.evaluate(() => {
        document.querySelector('[data-testid="cookie-banner"]')?.remove();
      });
    },
  },
});
