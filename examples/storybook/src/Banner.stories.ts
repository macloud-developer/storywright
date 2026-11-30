import type { Meta, StoryObj } from "@storybook/html-vite";
import { createPageWithBanner } from "./components";

const meta: Meta = {
  title: "Hooks/Banner",
};
export default meta;

/**
 * The `beforeScreenshot` hook in storywright.config.ts removes the cookie
 * banner, so it must not appear in the screenshot.
 */
export const Default: StoryObj = {
  render: () => createPageWithBanner(),
};
