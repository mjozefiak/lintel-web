/**
 * Tells `onChange` when `element` enters or leaves the viewport, until the returned function is called.
 * Without `IntersectionObserver` it says nothing, so whatever waits for it keeps its final state.
 */
export function watch(
  element: Element,
  onChange: (visible: boolean) => void,
  options: IntersectionObserverInit = { threshold: 0.25 },
): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) onChange(entry.isIntersecting);
  }, options);
  observer.observe(element);
  return () => observer.disconnect();
}

/** False while the tab is hidden. */
export const pageShown = () => !document.hidden;

/** Tells `onChange` when the tab is hidden or shown again. */
export function watchPage(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
