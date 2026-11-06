'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { LauncherView, type LauncherHandlers } from '@/components/demos/LauncherView';
import { panel, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import {
  clipContent,
  resultsAnnouncement,
  searchContent,
  type ClipFilter,
  type Mode,
} from '@/lib/launcher';

const FILTERS: ClipFilter[] = ['all', 'text', 'link'];

/**
 * The hero launcher: type to search apps and files, `~/` to browse a folder, switch to clipboard
 * history. The keyboard shortcuts only work while focus is inside this panel.
 */
export default function LauncherDemo({ locale }: { locale: Locale }) {
  const p = (k: keyof typeof panel) => pick(panel[k], locale);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>('search');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [gone, setGone] = useState<ReadonlySet<number>>(new Set());
  const [armed, setArmed] = useState(-1);
  const [note, setNote] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const content = useMemo(
    () =>
      mode === 'clip' ? clipContent(filter, query, gone, locale) : searchContent(query, locale),
    [mode, filter, query, gone, locale],
  );
  const count = content.flat.length;
  const current = Math.min(selected, Math.max(0, count - 1));

  // Announced only after the visitor did something, never on load.
  const live = touched ? resultsAnnouncement(count, locale) : '';
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const flash = useCallback((text: string, ms = 1800) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), ms);
  }, []);

  const open = useCallback((next: Mode) => {
    setMode(next);
    setQuery('');
    setSelected(0);
    setArmed(-1);
    setGone(new Set());
    setFilter('all');
    setTouched(true);
    input.current?.focus({ preventScroll: true });
  }, []);

  const close = useCallback(() => {
    setMode('search');
    setQuery('');
    setSelected(0);
    setArmed(-1);
    setNote(null);
    input.current?.blur();
  }, []);

  const act = useCallback(
    (index: number, reveal: boolean) => {
      const row = content.flat[index];
      if (!row) return;
      if (row.clip) flash(p('pasted'));
      else flash((reveal ? p('revealed') : p('opened')) + row.name);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [content, flash, locale],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const meta = e.metaKey || e.ctrlKey;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (count) setSelected((current + (e.key === 'ArrowDown' ? 1 : count - 1)) % count);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      act(current, e.metaKey);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.ctrlKey && e.key.toLowerCase() === 'x' && mode === 'clip') {
      e.preventDefault();
      const row = content.flat[current];
      if (!row?.clip) return;
      const clipIndex = row.clip.index;
      if (armed === current) {
        setGone((g) => new Set(g).add(clipIndex));
        setArmed(-1);
        flash(p('deleted'), 1400);
      } else {
        setArmed(current);
        flash(p('confirmDelete'));
      }
    } else if (mode === 'clip' && meta && /^[1-3]$/.test(e.key)) {
      e.preventDefault();
      setFilter(FILTERS[Number(e.key) - 1] ?? 'all');
      setSelected(0);
    }
  };

  const onStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.code === 'Space') {
      e.preventDefault();
      open('search');
    } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.code === 'KeyV') {
      e.preventDefault();
      open('clip');
    }
  };

  const handlers: LauncherHandlers = {
    inputRef: input,
    onQuery: (e) => {
      setQuery(e.target.value);
      setSelected(0);
      setArmed(-1);
      setNote(null);
      setTouched(true);
    },
    onKeyDown,
    onFilter: (f) => {
      setFilter(f);
      setSelected(0);
      input.current?.focus({ preventScroll: true });
    },
    onHover: (i) => setSelected(i),
    onPick: (i) => {
      setSelected(i);
      act(i, false);
    },
    onTry: (sample) => {
      setMode('search');
      setQuery(sample);
      setSelected(0);
      setTouched(true);
      input.current?.focus({ preventScroll: true });
    },
    onKey: (k) => (k === 'esc' ? close() : open(k === 'clip' ? 'clip' : 'search')),
    live,
  };

  return (
    <div className="island-fill" onKeyDown={onStageKeyDown}>
      <LauncherView
        locale={locale}
        state={{ mode, query, selected: current, filter, content, note }}
        handlers={handlers}
      />
    </div>
  );
}
