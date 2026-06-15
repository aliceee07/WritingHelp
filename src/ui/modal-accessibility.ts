const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])"
].join(",");

export function installModalAccessibility(): void {
  const backdrops = Array.from(document.querySelectorAll<HTMLElement>(".modal-backdrop"));
  let activeModal: HTMLElement | null = null;
  let returnFocus: HTMLElement | null = null;

  function visibleModal(): HTMLElement | null {
    return [...backdrops].reverse().find((backdrop) => !backdrop.hidden) || null;
  }

  function activate(modal: HTMLElement): void {
    if (activeModal === modal) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeModal = modal;
    const target = modal.querySelector<HTMLElement>("[autofocus], input, textarea, select, button");
    window.setTimeout(() => target?.focus(), 0);
  }

  function syncActiveModal(): void {
    const nextModal = visibleModal();
    if (nextModal) {
      activate(nextModal);
      return;
    }
    if (activeModal) {
      activeModal = null;
      returnFocus?.focus();
      returnFocus = null;
    }
  }

  const observer = new MutationObserver(syncActiveModal);
  backdrops.forEach((backdrop) => observer.observe(backdrop, { attributes: true, attributeFilter: ["hidden"] }));

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !activeModal) return;
    const focusable = Array.from(activeModal.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (element) => element.offsetParent !== null
    );
    if (!focusable.length) {
      event.preventDefault();
      activeModal.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  syncActiveModal();
}
