'use client';

import { useEffect } from 'react';
import { currentMotion } from '@/lib/motion';

const ORDER = ['hum', 'band', 'demos'] as const;
type Part = { slot: (typeof ORDER)[number]; run: () => void };

let parts: Part[] = [];
let open = false;
let pending = false;

/** Runs when the browser has nothing better to do, after 1.5 seconds at the latest. */
function whenIdle(run: () => void): void {
  if (typeof window.requestIdleCallback === 'function')
    window.requestIdleCallback(run, { timeout: 1500 });
  else window.setTimeout(run, 200);
}

/** Starts the first waiting part by `ORDER`. Each gets an idle moment of its own, so no task is long. */
function startNext(): void {
  if (!open || pending || parts.length === 0) return;
  pending = true;
  whenIdle(() => {
    pending = false;
    const part = ORDER.flatMap((slot) => parts.filter((p) => p.slot === slot))[0];
    parts = parts.filter((p) => p !== part);
    try {
      part?.run();
    } finally {
      startNext();
    }
  });
}

/**
 * Registers a moving part of the page. `Boot` starts them after load and idle: Hum, the sound band, then
 * the demos, which also wait until they are in view (`playInView`). Returns a function that withdraws it.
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
  startNext();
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
 * The reveal for browsers without scroll timelines. Only what is still below the screen is hidden, so
 * nothing that was painted disappears, and it shows as soon as its edge comes into view.
 */
function revealOnScroll(): () => void {
  if (currentMotion() !== 'on' || CSS.supports('animation-timeline: view()')) return () => {};
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.removeAttribute('data-wait');
      observer.unobserve(target);
    }
  });
  const waiting = [...document.querySelectorAll('.rv, .rv-l, .rv-s')].filter(
    (block) => block.getBoundingClientRect().top >= window.innerHeight,
  );
  for (const block of waiting) {
    block.setAttribute('data-wait', '');
    observer.observe(block);
  }
  return () => {
    observer.disconnect();
    for (const block of waiting) block.removeAttribute('data-wait');
  };
}

/**
 * Starts everything that moves on a page, once per page. Without it, without JavaScript and with motion
 * paused or off, the page stands in its final state.
 */
export function Boot() {
  useEffect(() => {
    const stops = 'IntersectionObserver' in window ? [blinkEyebrows(), revealOnScroll()] : [];
    if (document.readyState === 'complete') openStart();
    else window.addEventListener('load', openStart, { once: true });
    return () => {
      window.removeEventListener('load', openStart);
      for (const stop of stops) stop();
    };
  }, []);
  return null;
}
