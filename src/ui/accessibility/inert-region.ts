const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])"
].join(",");

export function setRegionInert(container: HTMLElement, inert: boolean): void {
  if (inert) {
    container.setAttribute("inert", "");
    container.setAttribute("aria-hidden", "true");
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR).forEach((element) => {
      if (!element.dataset.prevTabindex) {
        element.dataset.prevTabindex = element.getAttribute("tabindex") ?? "";
      }
      element.tabIndex = -1;
    });
    if (container.contains(document.activeElement)) {
      (document.body as HTMLElement).focus();
    }
  } else {
    container.removeAttribute("inert");
    container.setAttribute("aria-hidden", "false");
    container.querySelectorAll<HTMLElement>("[data-prev-tabindex]").forEach((element) => {
      const previous = element.dataset.prevTabindex;
      if (previous === "") element.removeAttribute("tabindex");
      else if (previous !== undefined) element.tabIndex = Number(previous);
      delete element.dataset.prevTabindex;
    });
  }
}

export function isFocusableWithin(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.closest("[inert]") && element.offsetParent !== null
  );
}
