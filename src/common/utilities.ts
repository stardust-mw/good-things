export function noop() {
  return null;
}

export function deepEqual(x: unknown, y: unknown): boolean {
  if (x === y) return true;
  if (!x || !y || typeof x !== "object" || typeof y !== "object") return false;

  const xRecord = x as Record<string, unknown>;
  const yRecord = y as Record<string, unknown>;
  const xKeys = Object.keys(xRecord);
  const yKeys = Object.keys(yRecord);

  return (
    xKeys.length === yKeys.length &&
    xKeys.every((key) => deepEqual(xRecord[key], yRecord[key]))
  );
}

export function isEmpty(value: unknown) {
  if (value === 0) return false;
  if (!value) return true;
  if (typeof value === "object") return true;

  const text = value.toString();
  return text.trim().length === 0;
}

export function classNames(...args: unknown[]): string {
  const classes: string[] = [];

  for (const arg of args) {
    if (!arg) continue;

    if (typeof arg === "string" || typeof arg === "number") {
      classes.push(String(arg));
      continue;
    }

    if (Array.isArray(arg)) {
      const inner = classNames(...arg);
      if (inner) classes.push(inner);
      continue;
    }

    if (typeof arg === "object") {
      for (const [key, value] of Object.entries(arg)) {
        if (value) classes.push(key);
      }
    }
  }

  return classes.join(" ");
}

export function leftPad(input: string, length: number) {
  const zerosNeeded = length - input.length;
  if (zerosNeeded <= 0) return input;
  return `${"0".repeat(zerosNeeded)}${input}`;
}

const focusableSelectors = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
];

export const isFocusableElement = (
  element: EventTarget | null,
): element is HTMLElement => {
  if (!element || !(element instanceof HTMLElement)) return false;
  return element.matches(focusableSelectors.join(", "));
};

export const findNextFocusable = (
  element: Element | null,
  direction: "next" | "previous" = "next",
): HTMLElement | null => {
  if (!element) return null;

  const focusableElements = Array.from(
    document.querySelectorAll<HTMLElement>(focusableSelectors.join(", ")),
  );
  const currentIndex = focusableElements.indexOf(element as HTMLElement);

  if (currentIndex === -1 || focusableElements.length === 0) return null;

  const nextIndex =
    direction === "next"
      ? (currentIndex + 1) % focusableElements.length
      : (currentIndex - 1 + focusableElements.length) % focusableElements.length;

  return focusableElements[nextIndex] ?? null;
};

export const findFocusableDescendant = (
  container: Element | null,
  currentFocused: Element | null = null,
  direction: "next" | "previous" = "next",
): HTMLElement | null => {
  if (!container) return null;

  const focusableElements = Array.from(
    container.querySelectorAll<HTMLElement>(focusableSelectors.join(", ")),
  );
  if (focusableElements.length === 0) return null;

  let index = 0;
  if (currentFocused) {
    const currentIndex = focusableElements.indexOf(currentFocused as HTMLElement);
    if (currentIndex !== -1) {
      index = direction === "next" ? currentIndex + 1 : currentIndex - 1;
    }
  }

  if (index >= 0 && index < focusableElements.length) {
    return focusableElements[index] ?? null;
  }

  return null;
};

export function onHandleAppearanceModeChange(className?: string) {
  document.body.classList.forEach((existingClass) => {
    if (existingClass.startsWith("tint-")) {
      document.body.classList.remove(existingClass);
    }
  });

  if (className) document.body.classList.add(className);
}

export function onHandleAppearanceChange(className?: string) {
  document.body.classList.forEach((existingClass) => {
    if (existingClass.startsWith("theme-")) {
      document.body.classList.remove(existingClass);
    }
  });

  document.body.classList.add(className || "theme-light");
}

export function onHandleFontChange(className?: string) {
  document.body.classList.forEach((existingClass) => {
    if (existingClass.startsWith("font-")) {
      document.body.classList.remove(existingClass);
    }
  });

  if (className) document.body.classList.add(className);
}
