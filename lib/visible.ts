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
  // The first report says `isIntersecting` for any part in view, so the ratio has to be checked too. The
  // margin covers the rounding of a ratio reported right at the threshold.
  const least = Math.min(...[options.threshold ?? 0].flat()) - 0.001;
  let stopped = false;
  const observer = new IntersectionObserver((entries) => {
    // Entries that were queued before `disconnect` still arrive.
    for (const { isIntersecting, intersectionRatio } of entries)
      if (!stopped) onChange(isIntersecting && intersectionRatio >= least);
  }, options);
  observer.observe(element);
  return () => {
    stopped = true;
    observer.disconnect();
  };
}

/** False while the tab is hidden. */
export const pageShown = () => !document.hidden;

/** Tells `onChange` when the tab is hidden or shown again. */
export function watchPage(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
