const roleSelectors: Record<string, string[]> = {
  button: ["button", "[role=button]", "input[type=button]", "input[type=submit]"],
  link: ["a", "[role=link]"],
  textbox: ["input[type=text]", "textarea", "[role=textbox]"],
  combobox: ["select", "[role=combobox]"],
  heading: ["h1", "h2", "h3", "h4", "h5", "h6", "[role=heading]"],
  table: ["table", "[role=table]"]
};

export function isVisible(element: Element): boolean {
  if (!element.isConnected) {
    return false;
  }
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  if (style.visibility === "hidden" || style.display === "none") {
    return false;
  }
  if (rect.width === 0 && rect.height === 0) {
    return true;
  }
  return rect.width > 0 && rect.height > 0;
}

export function getVisibleText(element: Element): string {
  return element.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

export function getAriaLabel(element: Element): string {
  if (!(element instanceof HTMLElement)) {
    return "";
  }
  const ariaLabel = element.getAttribute("aria-label");
  if (ariaLabel) {
    return ariaLabel.trim();
  }
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    const labelElement = document.getElementById(labelledBy);
    if (labelElement) {
      return getVisibleText(labelElement);
    }
  }
  if (element instanceof HTMLInputElement && element.id) {
    const label = document.querySelector(`label[for="${element.id}"]`);
    if (label) {
      return getVisibleText(label);
    }
  }
  if (element instanceof HTMLInputElement) {
    if (element.placeholder) {
      return element.placeholder;
    }
    if (element.name) {
      return element.name;
    }
  }
  return "";
}

export function matchAccessibleName(element: Element, target: string): boolean {
  const compare = (value: string) => value.toLowerCase().includes(target.toLowerCase());
  const aria = getAriaLabel(element);
  if (aria && compare(aria)) {
    return true;
  }
  const text = getVisibleText(element);
  if (text && compare(text)) {
    return true;
  }
  return false;
}

export function queryByRole(role: string): HTMLElement[] {
  const selectors = roleSelectors[role.toLowerCase()];
  const defaultSelector = `[role="${role}"]`;
  const searchSelectors = selectors ? [...selectors, defaultSelector] : [defaultSelector];
  const matches = new Set<HTMLElement>();
  searchSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((element) => {
      if (element instanceof HTMLElement && isVisible(element)) {
        matches.add(element);
      }
    });
  });
  return Array.from(matches);
}
