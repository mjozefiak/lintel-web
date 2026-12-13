'use client';

import { useEffect } from 'react';
import { mayMove, watchMayMove } from '@/lib/visible';

const REVEALED = '.rv, .rv-l, .rv-s';
const ORDER = ['hum', 'band', 'demos'] as const;
type Part = { slot: (typeof ORDER)[number]; run: () => void };

let parts: Part[] = [];
let open = false;
/** Cancels the idle moment that is booked. */
let cancel: (() => void) | undefined;
let unwatch: (() => void) | undefined;

/** Runs when the browser has nothing better to do, after 1.5 seconds at the latest. */
function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}

/** Starts the first waiting part by `ORDER`. Each gets an idle moment of its own, so no task is long. */
function startNext(): void {
  if (!open || cancel || parts.length === 0 || !mayMove()) return;
  cancel = whenIdle(() => {
    cancel = undefined;
    const part = ORDER.flatMap((slot) => parts.filter((p) => p.slot === slot))[0];
    parts = parts.filter((p) => p !== part);
    try {
      part?.run();
    } finally {
      startNext();
    }
  });
}

function drop(): void {
  cancel?.();
  cancel = undefined;
}

/** Without motion nothing is booked; what still waits starts when motion is back. */
function onSetting(): void {
  if (mayMove()) startNext();
  else drop();
}

/**
 * Registers a moving part of the page. `Boot` starts them after load and idle: Hum, the sound band, then
 * the demos, which also wait until they are in view (`playInView`). Without motion none of them starts.
 * Returns a function that withdraws it.
 */
export function startInOrder(slot: Part['slot'], run: () => void): () => void {
  const part: Part = { slot, run };
  parts.push(part);
  startNext();
  return () => {
    parts = parts.filter((p) => p !== part);
  };
}

/** Lets the registered parts start. `Boot` calls it once the page has loaded. */
export function openStart(): void {
  open = true;
  unwatch ??= watchMayMove(onSetting);
  startNext();
}

/** `Boot` calls it when its page goes away. The parts stay with whoever registered them. */
export function closeStart(): void {
  open = false;
  drop();
  unwatch?.();
  unwatch = undefined;
}

/** The cursor of a section label blinks a few times whenever the label comes into view. */
function blinkEyebrows(): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        target.toggleAttribute('data-in', isIntersecting);
    },
    { threshold: 1 },
  );
  for (const label of document.querySelectorAll('.eyebrow')) observer.observe(label);
  return () => observer.disconnect();
}

/**
 * The reveal for browsers without scroll timelines. Only what is still below the screen is moved aside, so
 * nothing that was painted moves, and it comes in as soon as its edge is in view. A block is hidden only
 * once the observer has taken it; if that fails, every block stays as it was.
 */
export function revealOnScroll(): () => void {
  if (!mayMove() || CSS.supports('animation-timeline: view()')) return () => {};
  const waiting: Element[] = [];
  let observer: IntersectionObserver | undefined;
  const restore = () => {
    observer?.disconnect();
    for (const block of waiting) block.removeAttribute('data-wait');
  };
  try {
    observer = new IntersectionObserver((entries, self) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.removeAttribute('data-wait');
        self.unobserve(target);
      }
    });
    for (const block of document.querySelectorAll(REVEALED)) {
      if (block.getBoundingClientRect().top < window.innerHeight) continue;
      observer.observe(block);
      waiting.push(block);
      block.setAttribute('data-wait', '');
    }
  } catch {
    restore();
    return () => {};
  }
  return restore;
}

/**
 * A block that takes keyboard focus is complete from then on. The stylesheet does that while the focus is
 * there; this keeps it, so the block does not move back under the pointer when the focus leaves.
 */
function completeOnFocus(): () => void {
  const complete = ({ target }: FocusEvent) => {
    if (!(target instanceof Element) || !target.matches(':focus-visible')) return;
    const block = target.closest(REVEALED);
    block?.removeAttribute('data-wait');
    block?.setAttribute('data-shown', '');
  };
  document.addEventListener('focusin', complete);
  return () => document.removeEventListener('focusin', complete);
}

/**
 * Starts everything that moves on a page, once per page. Without it, without JavaScript, with motion
 * paused or off and in forced colours, the page stands in its final state.
 */
export function Boot() {
  useEffect(() => {
    const stops = [completeOnFocus()];
    if ('IntersectionObserver' in window) stops.push(blinkEyebrows(), revealOnScroll());
    if (document.readyState === 'complete') openStart();
    else window.addEventListener('load', openStart, { once: true });
    return () => {
      window.removeEventListener('load', openStart);
      closeStart();
      for (const stop of stops) stop();
    };
  }, []);
  return null;
}
