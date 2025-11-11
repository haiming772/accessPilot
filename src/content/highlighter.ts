const HIGHLIGHT_ID = "accesspilot-highlight";

export function highlightElement(element: Element): void {
  let outline = document.getElementById(HIGHLIGHT_ID) as HTMLDivElement | null;
  if (!outline) {
    outline = document.createElement("div");
    outline.id = HIGHLIGHT_ID;
    outline.style.position = "fixed";
    outline.style.pointerEvents = "none";
    outline.style.border = "2px solid #2563eb";
    outline.style.zIndex = "2147483647";
    document.documentElement.appendChild(outline);
  }
  const rect = element.getBoundingClientRect();
  outline.style.top = `${rect.top + window.scrollY}px`;
  outline.style.left = `${rect.left + window.scrollX}px`;
  outline.style.width = `${rect.width}px`;
  outline.style.height = `${rect.height}px`;
}

export function clearHighlight(): void {
  const outline = document.getElementById(HIGHLIGHT_ID);
  if (outline?.parentElement) {
    outline.remove();
  }
}