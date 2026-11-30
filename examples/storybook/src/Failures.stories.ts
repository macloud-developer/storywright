import type { Meta, StoryObj } from "@storybook/html-vite";
import { expect, within } from "storybook/test";
import { createButton } from "./components";

/**
 * Stories that fail on purpose. They are excluded from the normal run and
 * only included by `vrt:failures` (see storywright.config.ts).
 */
const meta: Meta = {
  title: "Failures/Broken",
};
export default meta;

/** The play function fails an assertion. */
export const PlayThrows: StoryObj = {
  render: () => createButton("Rendered"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button")).toHaveTextContent("Not what is rendered");
  },
};

/** Rendering itself throws. */
export const RenderThrows: StoryObj = {
  render: () => {
    throw new Error("This story fails to render");
  },
};
