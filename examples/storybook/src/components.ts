const FONT = "16px/1.5 system-ui, sans-serif";

export function createButton(label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.style.cssText = `font: ${FONT}; padding: 8px 16px; border: 1px solid #0969da; border-radius: 6px; background: #0969da; color: #fff; cursor: pointer;`;
  return button;
}

/** A counter: the screenshot shows how many times the button was clicked. */
export function createCounter(): HTMLElement {
  const root = document.createElement("div");
  root.style.cssText = `font: ${FONT}; display: flex; align-items: center; gap: 16px;`;

  const output = document.createElement("output");
  output.setAttribute("aria-label", "Count");
  output.textContent = "0";
  output.style.cssText =
    "display: inline-block; min-width: 3ch; font-size: 32px; font-weight: 700; text-align: center;";

  const button = createButton("Increment");
  button.addEventListener("click", () => {
    output.textContent = String(Number(output.textContent) + 1);
  });

  root.append(output, button);
  return root;
}

/** Page content covered by a cookie banner, which a hook is expected to dismiss. */
export function createPageWithBanner(): HTMLElement {
  const root = document.createElement("div");
  root.style.cssText = `font: ${FONT}; min-height: 200px;`;

  const content = document.createElement("p");
  content.textContent = "Page content that the cookie banner should not cover.";

  const banner = document.createElement("div");
  banner.dataset.testid = "cookie-banner";
  banner.textContent = "We use cookies.";
  banner.style.cssText =
    "position: fixed; left: 0; right: 0; bottom: 0; padding: 16px; background: #1f2328; color: #fff;";

  root.append(content, banner);
  return root;
}
