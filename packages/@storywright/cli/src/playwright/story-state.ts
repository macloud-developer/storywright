/**
 * What the page records about the story being rendered. Filled in by the
 * script that `initPage` installs, read by `stabilizePage`.
 */
export interface StoryState {
  /** The Storybook channel was found, so `status` will be updated. */
  hooked: boolean;
  status: "pending" | "rendered" | "error";
  errors: string[];
}

export type StoryWindow = Window & { __STORYWRIGHT_STORY__?: StoryState };

/**
 * Record how Storybook finishes rendering the story.
 *
 * Storybook reports progress on its channel: `storyRendered` once the story
 * is rendered and its play function has completed, or an error event when
 * rendering or the play function fails. The preview assigns the channel to
 * `window.__STORYBOOK_ADDONS_CHANNEL__`, so a setter on that property
 * subscribes before any event can be emitted. No timers are involved, which
 * matters because the page clock is controlled.
 *
 * Runs in the browser: it must not reference anything outside its own body.
 */
export function recordStoryState(): void {
  const state: StoryState = { hooked: false, status: "pending", errors: [] };
  (window as StoryWindow).__STORYWRIGHT_STORY__ = state;

  const describe = (value: unknown): string => {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      const { name, message, title, description } = value as Record<string, unknown>;
      if (typeof message === "string") {
        return typeof name === "string" && name !== "" ? `${name}: ${message}` : message;
      }
      if (typeof title === "string") {
        return typeof description === "string" ? `${title}\n${description}` : title;
      }
    }
    return "";
  };

  const fail = (label: string, detail?: unknown): void => {
    const text = describe(detail);
    const message = text === "" ? label : `${label}: ${text}`;
    if (!state.errors.includes(message)) state.errors.push(message);
    state.status = "error";
  };

  const subscribe = (channel: unknown): void => {
    if (state.hooked || !channel || typeof channel !== "object") return;
    const on = (channel as { on?: unknown }).on;
    if (typeof on !== "function") return;
    const listen = (event: string, listener: (payload: unknown) => void): void => {
      on.call(channel, event, listener);
    };
    state.hooked = true;

    listen("storyRendered", () => {
      if (state.status === "pending") state.status = "rendered";
    });
    listen("playFunctionThrewException", (error) => fail("Play function failed", error));
    listen("unhandledErrorsWhilePlaying", (errors) => {
      for (const error of Array.isArray(errors) ? errors : [errors]) {
        fail("Unhandled error while playing", error);
      }
    });
    listen("storyThrewException", (error) => fail("Story failed to render", error));
    listen("storyErrored", (error) => fail("Story failed to render", error));
    listen("storyMissing", () => fail("Story not found in this Storybook"));
  };

  let channel: unknown;
  Object.defineProperty(window, "__STORYBOOK_ADDONS_CHANNEL__", {
    configurable: true,
    enumerable: true,
    get: () => channel,
    set: (value: unknown) => {
      channel = value;
      subscribe(value);
    },
  });
}
