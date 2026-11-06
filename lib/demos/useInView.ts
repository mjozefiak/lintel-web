'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * True once `ref` has been at least `threshold` visible. With `once` (the default) it stays true,
 * so a demo starts the first time it is seen and never restarts by scrolling.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { threshold = 0.5, once = true }: { threshold?: number; once?: boolean } = {},
): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold, once]);
  return inView;
}
