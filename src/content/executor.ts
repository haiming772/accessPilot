import type { Intent } from "../background/schema";
import { findCandidates } from "./selectors";
import { highlightElement, clearHighlight } from "./highlighter";
import { isSensitiveField, describeElement } from "./guards";

export interface ExecutionResult {
  success: boolean;
  detail: string;
  data?: string;
  choices?: string[];
}

function reveal(element: HTMLElement) {
  element.scrollIntoView({ behavior: "smooth", block: "center" });
  highlightElement(element);
  element.focus({ preventScroll: true });
}

export async function executeIntent(intent: Intent): Promise<ExecutionResult> {
  switch (intent.kind) {
    case "CLICK":
    case "NAVIGATE": {
      return performClick(intent.target);
    }
    case "FILL": {
      return performFill(intent.target, intent.value);
    }
    case "FILTER": {
      return performFill(intent.field, intent.value);
    }
    case "READ": {
      return performRead(intent.target);
    }
    case "SCROLL": {
      return performScroll(intent.direction);
    }
    case "SUBMIT": {
      return performSubmit(intent.target);
    }
    case "CONFIRM":
    case "CANCEL": {
      return { success: true, detail: `Captured ${intent.kind.toLowerCase()} intent.` };
    }
    default:
      return { success: false, detail: `Unsupported intent ${intent.kind}` };
  }
}

async function pickElement(
  target: string
): Promise<{ element: HTMLElement | null; disambiguation?: string[] }> {
  const candidates = await findCandidates(target);
  if (candidates.length === 0) {
    return { element: null };
  }
  if (candidates.length > 1) {
    const disambiguation = candidates
      .slice(0, 5)
      .map((match) => describeElement(match.element))
      .filter(Boolean);
    return { element: null, disambiguation };
  }
  return { element: candidates[0].element };
}

async function performClick(target: string): Promise<ExecutionResult> {
  const { element, disambiguation } = await pickElement(target);
  if (disambiguation) {
    return { success: false, detail: "Multiple matches", choices: disambiguation };
  }
  if (!element) {
    return { success: false, detail: `Unable to find ${target}` };
  }
  reveal(element);
  element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  clearHighlight();
  return { success: true, detail: `Clicked ${target}` };
}

async function performFill(target: string, value: string): Promise<ExecutionResult> {
  const { element, disambiguation } = await pickElement(target);
  if (disambiguation) {
    return { success: false, detail: "Multiple matches", choices: disambiguation };
  }
  if (!element) {
    return { success: false, detail: `Unable to locate field ${target}` };
  }
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)) {
    return { success: false, detail: "Target is not an input element" };
  }
  if (isSensitiveField(element)) {
    return { success: false, detail: "Field blocked for safety" };
  }
  reveal(element);
  if (element instanceof HTMLSelectElement) {
    const option = Array.from(element.options).find((item) => item.text.toLowerCase().includes(value.toLowerCase()));
    if (option) {
      element.value = option.value;
    }
  } else {
    element.value = value;
  }
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  clearHighlight();
  return { success: true, detail: `Filled ${target}` };
}

async function performRead(target = "body"): Promise<ExecutionResult> {
  if (target === "body") {
    const text = document.body.textContent?.replace(/\s+/g, " ").trim().slice(0, 400) ?? "";
    return { success: true, detail: text, data: text };
  }
  const { element, disambiguation } = await pickElement(target);
  if (disambiguation) {
    return { success: false, detail: "Multiple matches", choices: disambiguation };
  }
  if (!element) {
    return { success: false, detail: `Unable to read ${target}` };
  }
  const text = element.textContent?.replace(/\s+/g, " ").trim().slice(0, 400) ?? "";
  return { success: true, detail: text, data: text };
}

async function performScroll(direction: "up" | "down"): Promise<ExecutionResult> {
  const amount = direction === "up" ? -300 : 300;
  window.scrollBy({ top: amount, behavior: "smooth" });
  return { success: true, detail: `Scrolled ${direction}` };
}

async function performSubmit(target?: string): Promise<ExecutionResult> {
  if (target) {
    const { element, disambiguation } = await pickElement(target);
    if (disambiguation) {
      return { success: false, detail: "Multiple matches", choices: disambiguation };
    }
    if (element instanceof HTMLFormElement) {
      element.requestSubmit();
      return { success: true, detail: "Form submitted" };
    }
  }
  const activeForm = document.activeElement?.closest("form") as HTMLFormElement | null;
  if (activeForm) {
    activeForm.requestSubmit();
    return { success: true, detail: "Form submitted" };
  }
  return { success: false, detail: "No form to submit" };
}
