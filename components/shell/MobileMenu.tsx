'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * The menu of narrow screens: a `<details>`, so it opens without JavaScript. The stylesheet hides the page
 * behind it and stops its scrolling. The script only adds Escape, and closes it when a link is followed or
 * the screen gets wide.
 */
export function MobileMenu({ button, children }: { button: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const close = () => {
      details.open = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !details.open) return;
      close();
      details.querySelector('summary')?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a')) close();
    };
    const wide = window.matchMedia('(min-width: 960px)');
    document.addEventListener('keydown', onKeyDown);
    details.addEventListener('click', onClick);
    wide.addEventListener('change', close);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      details.removeEventListener('click', onClick);
      wide.removeEventListener('change', close);
    };
  }, []);
  return (
    <details className="mnav" ref={ref}>
      <summary className="ibtn">{button}</summary>
      {children}
    </details>
  );
}
