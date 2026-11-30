import type { Meta, StoryObj } from "@storybook/html-vite";
import { createButton } from "./components";

const meta: Meta = {
  title: "Basic/Button",
};
export default meta;

/** No play function: the baseline case. */
export const Primary: StoryObj = {
  render: () => createButton("Primary"),
};
