const sensitivePattern = /(password|otp|one-time|passcode|2fa|mfa)/i;

export function isSensitiveField(element: HTMLElement): boolean {
  if (element instanceof HTMLInputElement) {
    const type = element.type?.toLowerCase();
    if (type === "password") {
      return true;
    }
    const identifier = `${element.id} ${element.name} ${element.placeholder}`;
    if (sensitivePattern.test(identifier)) {
      return true;
    }
  }
  return false;
}

export function describeElement(element: HTMLElement): string {
  const label = element.getAttribute("aria-label") ?? element.getAttribute("name") ?? element.textContent?.trim();
  return label ? label : element.tagName.toLowerCase();
}