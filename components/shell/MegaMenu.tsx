'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { DownIcon } from '@/components/ui/icons';

const HOVER_OPEN_MS = 110;
const HOVER_CLOSE_MS = 240;

const all = (scope: Element | null | undefined, selector: string) => [
  ...(scope?.querySelectorAll<HTMLElement>(selector) ?? []),
];
/** The item `step` places further, starting again at the ends. */
const around = <T,>(items: T[], index: number, step: number) =>
  items[(index + step + items.length) % items.length];

/**
 * The menu of wide screens: buttons that show a panel of links (the disclosure pattern, not `role="menu"`).
 * The panels are rendered on the server. A click, Enter or Space toggles one; a mouse also opens it by
 * hovering. Escape closes it, and so do a click outside and the focus leaving. Arrow keys move along the
 * bar and inside a panel; Tab stays native.
 */
export function MegaMenu({
  label,
  groups,
  children,
}: {
  label: string;
  groups: readonly { id: string; label: string; panel: ReactNode }[];
  /** The direct links after the groups, as `<li>` elements. */
  children?: ReactNode;
}) {
  const nav = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  /**
   * The group that a click or a key opened. With none, the pointer leaving closes the panel. Another one
   * than `open` means that the mouse moved on to that panel, so a click there keeps it open.
   */
  const pinned = useRef<string | null>(null);
  const timer = useRef<number>(undefined);

  const show = useCallback((id: string | null, byHover = false) => {
    window.clearTimeout(timer.current);
    if (!byHover) pinned.current = id;
    setOpen(id);
  }, []);
  const later = (ms: number, run: () => void) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };
  const openPanel = () => nav.current?.querySelector('.mega:not([hidden])');
  const openButton = () => nav.current?.querySelector<HTMLElement>('[aria-expanded="true"]');

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (open === null) return;
    const outside = (target: EventTarget | null) =>
      !(target instanceof Node && nav.current?.contains(target));
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const button = outside(document.activeElement)
        ? null
        : nav.current?.querySelector<HTMLElement>('[aria-expanded="true"]');
      show(null);
      button?.focus();
    };
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (outside(event.target)) show(null);
    };
    const onNarrow = () => show(null);
    const narrow = window.matchMedia('(max-width: 959px)');
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    narrow.addEventListener('change', onNarrow);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      narrow.removeEventListener('change', onNarrow);
    };
  }, [open, show]);

  const onEnter = (id: string, event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    if (open === id || openPanel()?.contains(document.activeElement)) return;
    if (open === null) later(HOVER_OPEN_MS, () => show(id, true));
    else show(id, true);
  };
  const onLeave = () => {
    window.clearTimeout(timer.current);
    if (pinned.current === null) later(HOVER_CLOSE_MS, () => show(null));
  };

  /** Where a key leads on the bar, or `undefined`. */
  const alongBar = (key: string, from: HTMLElement) => {
    const items = all(nav.current, '.nav-top');
    const index = items.indexOf(from);
    if (key === 'ArrowRight') return around(items, index, 1);
    if (key === 'ArrowLeft') return around(items, index, -1);
    if (key === 'Home') return items[0];
    if (key === 'End') return items.at(-1);
  };
  /** Where a key leads inside the open panel, or `undefined`. */
  const insidePanel = (key: string, from: HTMLElement) => {
    const links = all(openPanel(), 'a');
    const index = links.indexOf(from);
    if (key === 'Home') return links[0];
    if (key === 'End') return links.at(-1);
    if (key === 'ArrowDown') return around(links, index, 1);
    if (key === 'ArrowUp') return index === 0 ? openButton() : links[index - 1];
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    // The same row of the next column. The row above the columns leads to the first or the last one.
    const columns = all(openPanel(), '.mega-col').map((column) => all(column, 'a'));
    if (columns.length === 0) return;
    const step = key === 'ArrowRight' ? 1 : -1;
    const column = columns.findIndex((items) => items.includes(from));
    if (column < 0) return columns.at(step === 1 ? 0 : -1)?.[0];
    const next = around(columns, column, step) ?? [];
    return next[Math.min(columns[column]?.indexOf(from) ?? 0, next.length - 1)];
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const from = event.target;
    // With a modifier it is a shortcut of the browser, such as "back".
    if (!(from instanceof HTMLElement) || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const group = from.dataset.group;
    let to: HTMLElement | null | undefined;
    if (group && (key === 'ArrowDown' || key === 'ArrowUp')) {
      // The panel has to be in the page before one of its links can have the focus.
      flushSync(() => show(group));
      to = all(openPanel(), 'a').at(key === 'ArrowDown' ? 0 : -1);
    } else if (from.matches('.nav-top')) {
      to = alongBar(key, from);
      if (to && open !== null) show(to.dataset.group ?? null);
    } else to = insidePanel(key, from);
    if (!to) return;
    event.preventDefault();
    to.focus();
  };

  return (
    <nav
      className="dnav"
      aria-label={label}
      ref={nav}
      data-open={open === null ? undefined : ''}
      onKeyDown={onKeyDown}
      onPointerLeave={onLeave}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a')) show(null);
      }}
      onFocus={(event) => {
        // Someone who moves into the panel by keyboard keeps it, wherever the mouse is.
        if (openPanel()?.contains(event.target)) pinned.current = open;
      }}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !nav.current?.contains(relatedTarget)) show(null);
      }}
    >
      <ul>
        {groups.map(({ id, label: name, panel }) => (
          <li key={id} onPointerEnter={(event) => onEnter(id, event)}>
            <button
              className="nav-top"
              type="button"
              data-group={id}
              aria-expanded={open === id}
              aria-controls={`menu-${id}`}
              onClick={() => show(open === id && pinned.current === id ? null : id)}
            >
              {name}
              <DownIcon />
            </button>
            <div className="mega" id={`menu-${id}`} hidden={open !== id}>
              {panel}
            </div>
          </li>
        ))}
        {children}
      </ul>
    </nav>
  );
}
