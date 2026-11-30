import vm from "node:vm";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { recordStoryState, type StoryState } from "../src/playwright/story-state.js";

/** The part of Storybook's channel that the recorder uses. */
class FakeChannel {
  private listeners = new Map<string, ((payload: unknown) => void)[]>();

  on(event: string, listener: (payload: unknown) => void): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  emit(event: string, payload?: unknown): void {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }
}

type FakeWindow = { __STORYWRIGHT_STORY__?: StoryState; __STORYBOOK_ADDONS_CHANNEL__?: unknown };

describe("recordStoryState", () => {
  const globals = globalThis as { window?: unknown };
  const originalWindow = globals.window;
  let fakeWindow: FakeWindow;

  /** Install the recorder, then let "Storybook" create its channel. */
  function start(): { channel: FakeChannel; state: StoryState } {
    recordStoryState();
    const channel = new FakeChannel();
    fakeWindow.__STORYBOOK_ADDONS_CHANNEL__ = channel;
    const state = fakeWindow.__STORYWRIGHT_STORY__;
    if (!state) throw new Error("recorder did not install its state");
    return { channel, state };
  }

  beforeEach(() => {
    fakeWindow = {};
    globals.window = fakeWindow;
  });

  afterEach(() => {
    globals.window = originalWindow;
  });

  it("is pending and not hooked until Storybook creates its channel", () => {
    recordStoryState();

    expect(fakeWindow.__STORYWRIGHT_STORY__).toEqual({
      hooked: false,
      status: "pending",
      errors: [],
    });
  });

  it("subscribes as soon as the channel is assigned and keeps it readable", () => {
    const { channel, state } = start();

    expect(state.hooked).toBe(true);
    expect(state.status).toBe("pending");
    expect(fakeWindow.__STORYBOOK_ADDONS_CHANNEL__).toBe(channel);
  });

  it("is rendered once Storybook reports the story, play function included", () => {
    const { channel, state } = start();

    channel.emit("storyRendered", "button--primary");

    expect(state.status).toBe("rendered");
    expect(state.errors).toEqual([]);
  });

  it("reports a failing play function with its message", () => {
    const { channel, state } = start();

    channel.emit("playFunctionThrewException", {
      name: "Error",
      message: "expect(element).toHaveTextContent()",
      stack: "...",
    });

    expect(state.status).toBe("error");
    expect(state.errors).toEqual([
      "Play function failed: Error: expect(element).toHaveTextContent()",
    ]);
  });

  it("reports a story that throws while rendering", () => {
    const { channel, state } = start();

    channel.emit("storyThrewException", { name: "TypeError", message: "x is not a function" });

    expect(state.status).toBe("error");
    expect(state.errors).toEqual(["Story failed to render: TypeError: x is not a function"]);
  });

  it("reports render errors raised by the framework layer", () => {
    const { channel, state } = start();

    channel.emit("storyErrored", {
      title: "Expecting an HTML snippet",
      description: "Did you forget to return the HTML snippet from the story?",
    });

    expect(state.errors).toEqual([
      "Story failed to render: Expecting an HTML snippet\nDid you forget to return the HTML snippet from the story?",
    ]);
  });

  it("reports a story id that does not exist", () => {
    const { channel, state } = start();

    channel.emit("storyMissing", "button--removed");

    expect(state.status).toBe("error");
    expect(state.errors).toEqual(["Story not found in this Storybook"]);
  });

  it("reports unhandled errors raised while the play function ran", () => {
    const { channel, state } = start();

    channel.emit("unhandledErrorsWhilePlaying", [
      { name: "Error", message: "first" },
      { name: "Error", message: "second" },
    ]);

    expect(state.errors).toEqual([
      "Unhandled error while playing: Error: first",
      "Unhandled error while playing: Error: second",
    ]);
  });

  it("stays failed when Storybook still reports the story as rendered afterwards", () => {
    const { channel, state } = start();

    channel.emit("unhandledErrorsWhilePlaying", [{ name: "Error", message: "boom" }]);
    channel.emit("storyRendered", "button--primary");

    expect(state.status).toBe("error");
  });

  it("keeps each distinct message once", () => {
    const { channel, state } = start();
    const error = { name: "Error", message: "boom" };

    channel.emit("playFunctionThrewException", error);
    channel.emit("playFunctionThrewException", error);
    channel.emit("storyThrewException", error);

    expect(state.errors).toEqual([
      "Play function failed: Error: boom",
      "Story failed to render: Error: boom",
    ]);
  });

  it("falls back to the label when the payload carries no message", () => {
    const { channel, state } = start();

    channel.emit("storyThrewException", undefined);

    expect(state.errors).toEqual(["Story failed to render"]);
  });

  it("ignores values that are not a channel and hooks the real one later", () => {
    recordStoryState();
    fakeWindow.__STORYBOOK_ADDONS_CHANNEL__ = undefined;
    fakeWindow.__STORYBOOK_ADDONS_CHANNEL__ = { notAChannel: true };
    expect(fakeWindow.__STORYWRIGHT_STORY__?.hooked).toBe(false);

    const channel = new FakeChannel();
    fakeWindow.__STORYBOOK_ADDONS_CHANNEL__ = channel;
    channel.emit("storyRendered");

    expect(fakeWindow.__STORYWRIGHT_STORY__?.status).toBe("rendered");
  });

  it("is self-contained, because Playwright serializes it into the page", () => {
    // Run the function from its source text alone, as the browser does.
    const pageWindow: FakeWindow = {};
    vm.runInNewContext(`(${recordStoryState.toString()})();`, { window: pageWindow });

    const channel = new FakeChannel();
    pageWindow.__STORYBOOK_ADDONS_CHANNEL__ = channel;
    channel.emit("storyRendered");

    expect(pageWindow.__STORYWRIGHT_STORY__?.status).toBe("rendered");
  });
});
