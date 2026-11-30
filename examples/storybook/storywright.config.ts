import { defineConfig } from "@storywright/cli";

// `Failures/**` stories fail on purpose. Set STORYWRIGHT_INCLUDE_FAILURES=1
// (the `vrt:failures` script) to see how Storywright reports them.
const includeFailures = !!process.env.STORYWRIGHT_INCLUDE_FAILURES;

/** What the counter must show at the moment the screenshot is taken. */
const EXPECTED_COUNT: Record<string, string> = {
  "play-counter--initial": "0",
  "play-counter--clicked-three-times": "3",
  "play-counter--slow-play": "5",
};

export default defineConfig({
  exclude: includeFailures ? [] : ["Failures/**"],

  hooks: {
    beforeScreenshot: async (page, story) => {
      // The use case from the README: dismiss a cookie banner.
      await page.evaluate(() => {
        document.querySelector('[data-testid="cookie-banner"]')?.remove();
      });

      // Baselines are not committed, so the images alone cannot show that a
      // play function had finished. Check the DOM instead: a mismatch fails
      // the story and it is reported as an error.
      const expected = EXPECTED_COUNT[story.id];
      if (expected !== undefined) {
        const actual = await page.getByLabel("Count").textContent();
        if (actual !== expected) {
          throw new Error(
            `${story.id}: the counter shows ${actual}, expected ${expected}. Was the screenshot taken before the play function finished?`,
          );
        }
      }
    },
  },
});
