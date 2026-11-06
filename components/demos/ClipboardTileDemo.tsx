'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardTileView } from '@/components/demos/TileViews';
import { panel, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import { clipContent, type ClipFilter } from '@/lib/launcher';
import { useInView } from '@/lib/demos/useInView';
import { useTimeline } from '@/lib/demos/useTimeline';

const NO_CLIPS: ReadonlySet<number> = new Set();

/** Walks down the history by itself when seen, then pastes; filters and clicks take over. */
export default function ClipboardTileDemo({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.5 });
  const timeline = useTimeline();
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [selected, setSelected] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const pasted = pick(panel.pasted, locale);
  const flash = useCallback((text: string, ms: number) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), ms);
  }, []);

  useEffect(() => {
    if (!seen || started.current) return;
    started.current = true;
    timeline.play([
      { at: 1100, run: () => setSelected(1) },
      { at: 2200, run: () => setSelected(2) },
      { at: 3500, run: () => flash(pasted, 1800) },
    ]);
  }, [seen, timeline, flash, pasted]);

  const content = useMemo(() => clipContent(filter, '', NO_CLIPS, locale), [filter, locale]);

  return (
    <div ref={ref} className="island-fill">
      <ClipboardTileView
        locale={locale}
        filter={filter}
        selected={Math.min(selected, Math.max(0, content.flat.length - 1))}
        content={content}
        note={note}
        onFilter={(f) => {
          timeline.cancel();
          setFilter(f);
          setSelected(0);
        }}
        onPick={(i) => {
          timeline.cancel();
          setSelected(i);
          flash(pasted, 1600);
        }}
      />
    </div>
  );
}
