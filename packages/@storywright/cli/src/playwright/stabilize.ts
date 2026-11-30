/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import type { Page } from "@playwright/test";
import { recordStoryState, type StoryWindow } from "./story-state.js";

export interface StabilizeOptions {
  freezeTime: string;
  seed: number;
  disableAnimations: boolean;
}

/** How long to wait for Storybook to create its channel before giving up on it. */
const CHANNEL_TIMEOUT = 10000;

/**
 * Pre-navigation page setup for reproducible screenshots.
 * Must be called BEFORE page.goto().
 */
export async function initPage(page: Page, options: StabilizeOptions): Promise<void> {
  await page.clock.install({ time: new Date(options.freezeTime) });

  await page.addInitScript(recordStoryState);

  await page.addInitScript((seed: number) => {
    let s = seed;
    Math.random = () => {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }, options.seed);
}

/**
 * Post-navigation page stabilization for reproducible screenshots.
 * Must be called AFTER page.goto() has resolved.
 */
export async function stabilizePage(page: Page, options: StabilizeOptions): Promise<void> {
  if (options.disableAnimations) {
    await page.addStyleTag({
      content:
        "*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; }",
    });
  }

  // Wait for Storybook to finish the story, including its play function. A
  // story that fails to render, or whose play function fails, is not captured:
  // the screenshot would show Storybook's error screen.
  const storyHooked = await waitForStory(page);

  if (!storyHooked) {
    // No Storybook channel (initPage was not called, or the page is not a
    // Storybook preview): fall back to waiting for content inside
    // #storybook-root OR portal content on body.
    console.warn(
      "[storywright] could not connect to Storybook to track rendering; play functions are not awaited and story errors are not detected",
    );
    await page.waitForFunction(
      () => {
        const root = document.getElementById("storybook-root");
        if (!root) return false;
        if (root.childElementCount > 0) return true;
        for (const el of document.body.children) {
          if (el.tagName === "SCRIPT" || el.id === "storybook-root" || el.id === "storybook-docs")
            continue;
          return true;
        }
        return false;
      },
      { timeout: 10000 },
    );
  }

  // Wait for web fonts to finish loading
  await page.waitForFunction(() => document.fonts.ready);

  // Allow async renders to settle (multiple animation frames)
  // This must run BEFORE image checks so the framework has finished adding
  // all <img> elements to the DOM
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        let count = 0;
        const tick = () => {
          if (++count >= 3) return resolve(true);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

  // Wait for in-flight resource loads to settle first. This covers resources
  // document.images cannot see (CSS background images, video posters,
  // SVG <image>) and images not yet in the DOM (async fetches, Suspense,
  // delayed renders), which the poll below would miss if it ran while
  // document.images was still empty.
  await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});

  // Wait for every image to finish loading. Polling re-reads document.images
  // each time, so images added to the DOM after stabilization started are
  // also awaited. Lazy images are forced to eager on every poll for the same
  // reason.
  await page
    .waitForFunction(
      () => {
        const images = Array.from(document.images);
        for (const img of images) {
          if (img.loading === "lazy") img.loading = "eager";
        }
        return images.every((img) => img.complete);
      },
      { polling: 100, timeout: 10000 },
    )
    .catch(() => {
      console.warn(
        "[storywright] some images did not finish loading within 10s; screenshot may be incomplete",
      );
    });

  // A loaded image may still be undecoded and capture as a blank area
  await page.evaluate(() =>
    Promise.allSettled(Array.from(document.images).map((img) => img.decode())).then(
      () => undefined,
    ),
  );

  if (options.disableAnimations) {
    await page.evaluate(() => {
      for (const img of document.querySelectorAll("img")) {
        img.style.setProperty("opacity", "1", "important");
      }
    });
  }

  // Final stabilization delay for layout shifts
  await page.waitForTimeout(200);
}

/**
 * Wait until Storybook reports that the story has been rendered and its play
 * function has completed. Throws when Storybook reports a failure instead.
 *
 * Returns false when the page has no Storybook channel to listen to, in which
 * case the caller has to decide on its own when the story is ready.
 *
 * There is no timeout on the wait itself: a play function may take as long as
 * the test timeout allows.
 */
async function waitForStory(page: Page): Promise<boolean> {
  const hooked = await page
    .waitForFunction(() => (window as StoryWindow).__STORYWRIGHT_STORY__?.hooked === true, null, {
      timeout: CHANNEL_TIMEOUT,
    })
    .then(
      () => true,
      () => false,
    );
  if (!hooked) return false;

  await page.waitForFunction(
    () => (window as StoryWindow).__STORYWRIGHT_STORY__?.status !== "pending",
    null,
    { timeout: 0 },
  );

  const errors = await page.evaluate(() => {
    const state = (window as StoryWindow).__STORYWRIGHT_STORY__;
    return state?.status === "error" ? state.errors : [];
  });
  if (errors.length > 0) {
    throw new Error(`${errors.join("\n\n")}\n\nError code: SW_E_STORY_FAILED`);
  }
  return true;
}
