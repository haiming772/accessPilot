import { getVisibleText, matchAccessibleName, queryByRole, isVisible, getAriaLabel } from "./a11y";

interface SelectorMap {
  [key: string]: Record<string, string>;
}

export interface SelectorMatch {
  element: HTMLElement;
  strategy: string;
  score: number;
}

let cachedMap: SelectorMap | null = null;

async function loadSelectorMap(): Promise<SelectorMap> {
  if (cachedMap) {
    return cachedMap;
  }
  try {
    const url =
      typeof chrome !== "undefined" && chrome.runtime?.getURL
        ? chrome.runtime.getURL("selectorMap.json")
        : null;
    if (!url) {
      cachedMap = {};
      return cachedMap;
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Map not found");
    }
    cachedMap = (await response.json()) as SelectorMap;
  } catch {
    cachedMap = {};
  }
  return cachedMap;
}

function inferRole(target: string): string | null {
  const value = target.toLowerCase();
  if (value.includes("button") || value.includes("click")) {
    return "button";
  }
  if (value.includes("link")) {
    return "link";
  }
  if (value.includes("field") || value.includes("input")) {
    return "textbox";
  }
  if (value.includes("select") || value.includes("filter")) {
    return "combobox";
  }
  return null;
}

function searchTextSelectors(target: string): SelectorMatch[] {
  const normalized = target.toLowerCase();
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      "button, a, input, textarea, select, [role=button], [role=link], [role=textbox]"
    )
  );
  return candidates
    .filter((element) => isVisible(element))
    .filter((element) => getVisibleText(element).toLowerCase().includes(normalized))
    .map((element) => ({ element, strategy: "visible-text", score: 0.4 }));
}

function searchByLabel(target: string): SelectorMatch[] {
  const normalized = target.toLowerCase();
  const controls = Array.from(
    document.querySelectorAll<HTMLElement>("input, textarea, select")
  );
  return controls
    .filter((element) => {
      const label = getAriaLabel(element);
      return label.toLowerCase().includes(normalized);
    })
    .map((element) => ({ element, strategy: "label", score: 0.7 }));
}

async function searchSelectorMap(target: string): Promise<SelectorMatch[]> {
  const body = document.body as HTMLElement | null;
  const pageKey = body?.dataset.accesspilotMap ?? window.location.hostname;
  const map = await loadSelectorMap();
  const selector = map[pageKey]?.[target];
  if (!selector) {
    return [];
  }
  const element = document.querySelector<HTMLElement>(selector);
  if (element && isVisible(element)) {
    return [{ element, strategy: "selector-map", score: 1 }];
  }
  return [];
}

function searchByRole(target: string, role: string): SelectorMatch[] {
  return queryByRole(role)
    .filter((element) => matchAccessibleName(element, target))
    .map((element) => ({ element, strategy: `role:${role}`, score: 0.9 }));
}

export async function findCandidates(target: string): Promise<SelectorMatch[]> {
  const matches: SelectorMatch[] = [];
  const trimmed = target.trim();
  const role = inferRole(trimmed);
  if (role) {
    matches.push(...searchByRole(trimmed, role));
  }
  matches.push(...searchByLabel(trimmed));
  matches.push(...searchTextSelectors(trimmed));
  matches.push(...(await searchSelectorMap(trimmed)));
  const deduped = new Map<HTMLElement, SelectorMatch>();
  matches
    .sort((a, b) => b.score - a.score)
    .forEach((match) => {
      if (!deduped.has(match.element)) {
        deduped.set(match.element, match);
      }
    });
  return Array.from(deduped.values());
}
