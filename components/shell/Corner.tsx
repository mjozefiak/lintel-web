'use client';

import { useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { UpIcon } from '@/components/ui/icons';
import { overlaps } from '@/lib/overlap';
import { mayMove } from '@/lib/visible';

/** Goes to the top and gives the focus to the logo, so the next Tab starts there. */
function toTop(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  document.querySelector<HTMLElement>('.nav .brand')?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: mayMove() ? 'smooth' : 'auto' });
}

/** A link to the top of the page. Without JavaScript the browser follows `#top` itself. */
export function TopLink(link: Omit<ComponentProps<'a'>, 'href' | 'onClick'>) {
  return <a href="#top" onClick={toTop} {...link} />;
}

/**
 * The round back-to-top button in the corner of the screen, with the seat that Hum takes (`journey.ts`).
 * The seat is empty unless the page puts Hum in it from the start (`seat`). Focus scrolls clear of the button
 * (`scroll-padding-bottom` in `styles/shell.css`). When the page is then scrolled until the button would
 * cover the element with the focus, the button steps aside.
 *
 * `gated` is for a page with a journey of Hum: as in the v7 prototype the button (and its badge) is there only
 * while Hum sits in the corner, so not at the top of the page. The journey brings it (`data-shown`), and
 * without a script (or without the journey) it is always there.
 */
export function Corner({
  label,
  seat,
  gated,
}: {
  label: string;
  seat?: ReactNode;
  gated?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const corner = ref.current;
    if (!corner) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const focused = document.activeElement;
      const covers =
        !!focused &&
        focused !== document.body &&
        !corner.contains(focused) &&
        overlaps(focused.getBoundingClientRect(), corner.getBoundingClientRect());
      corner.toggleAttribute('data-away', covers);
    };
    const book = () => {
      frame ||= requestAnimationFrame(check);
    };
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener('focusin', book, { signal });
    document.addEventListener('focusout', book, { signal });
    // Captured, because the scrolling of a box inside the page does not bubble.
    document.addEventListener('scroll', book, { capture: true, passive: true, signal });
    window.addEventListener('resize', book, { signal });
    book();
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="corner" ref={ref} data-gated={gated ? '' : undefined}>
      <TopLink className="corner-button" aria-label={label} />
      <div id="corner-seat" className="corner-seat" aria-hidden="true">
        {seat}
      </div>
      <span className="corner-arrow" aria-hidden="true">
        <UpIcon />
      </span>
    </div>
  );
}
