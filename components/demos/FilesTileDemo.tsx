'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FilesTileView, type FilesMode } from '@/components/demos/TileViews';
import { filesSample } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import { filesTileContent } from '@/lib/launcher';
import { useInView } from '@/lib/demos/useInView';
import { useTimeline } from '@/lib/demos/useTimeline';

/** Types a sample query by itself when seen; the tabs switch between name search and path mode. */
export default function FilesTileDemo({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.5 });
  const timeline = useTimeline();
  const [mode, setMode] = useState<FilesMode>('files');
  const [typed, setTyped] = useState('');
  const started = useRef(false);

  const typeTo = useCallback(
    (full: string) => {
      const delay = full.length > 9 ? 120 : 170;
      setTyped('');
      timeline.play(
        Array.from({ length: full.length }, (_, i) => ({
          at: 250 + i * delay,
          run: () => setTyped(full.slice(0, i + 1)),
        })),
      );
    },
    [timeline],
  );

  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      typeTo(filesSample[mode]);
    }
  }, [seen, mode, typeTo]);

  const content = useMemo(() => filesTileContent(typed, mode, locale), [typed, mode, locale]);

  return (
    <div ref={ref} className="island-fill">
      <FilesTileView
        locale={locale}
        mode={mode}
        typed={typed}
        content={content}
        onMode={(m) => {
          setMode(m);
          typeTo(filesSample[m]);
        }}
      />
    </div>
  );
}
