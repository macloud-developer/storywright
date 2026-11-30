import type { Meta, StoryObj } from "@storybook/html-vite";
import { expect, userEvent, within } from "storybook/test";
import { createCounter } from "./components";

const meta: Meta = {
  title: "Play/Counter",
  render: () => createCounter(),
};
export default meta;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** No play function. Expected screenshot: 0. */
export const Initial: StoryObj = {};

/** Expected screenshot: 3. */
export const ClickedThreeTimes: StoryObj = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Increment" });
    await userEvent.click(button);
    await userEvent.click(button);
    await userEvent.click(button);
    await expect(canvas.getByLabelText("Count")).toHaveTextContent("3");
  },
};

/**
 * A play function that takes about 2.5 seconds. Expected screenshot: 5.
 * A screenshot taken before the play function has finished shows a lower count.
 */
export const SlowPlay: StoryObj = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Increment" });
    for (let i = 0; i < 5; i++) {
      await sleep(500);
      await userEvent.click(button);
    }
    await expect(canvas.getByLabelText("Count")).toHaveTextContent("5");
  },
};
