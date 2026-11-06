'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RECORD_BLOCKS,
  RECORD_DONE,
  RECORD_LINES,
  RecordView,
  type RecordState,
} from '@/components/demos/RecordView';
import { notes, pick, record } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import { useInView } from '@/lib/demos/useInView';
import { useTimeline } from '@/lib/demos/useTimeline';

const LINE_MS = 850;
const NOTE_MS = 230;
const IDLE: RecordState = { phase: 'idle', lines: 0, blocks: 0, clock: '12:40' };

/**
 * Plays the meeting once when it is first scrolled into view: the transcript fills in, the local
 * model "writes" the notes, then the final state stays. Skip jumps to it; Replay starts again.
 */
export default function RecordDemo({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.5 });
  const timeline = useTimeline();
  const [state, setState] = useState<RecordState>(IDLE);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);

  const play = useCallback(() => {
    const lines = notes[0]?.transcript ?? [];
    setPlaying(true);
    setState({ ...IDLE, phase: 'rec' });
    const steps = lines.map((line, i) => ({
      at: 500 + i * LINE_MS,
      run: () => setState((s) => ({ ...s, phase: 'rec', lines: i + 1, clock: line.at })),
    }));
    let t = 500 + RECORD_LINES * LINE_MS + 600;
    steps.push({ at: t, run: () => setState((s) => ({ ...s, phase: 'gen' })) });
    t += 1500;
    for (let i = 0; i < RECORD_BLOCKS; i++) {
      steps.push({
        at: t + 150 + i * NOTE_MS,
        run: () => setState((s) => ({ ...s, phase: 'gen', blocks: i + 1 })),
      });
    }
    steps.push({
      at: t + 150 + RECORD_BLOCKS * NOTE_MS + 300,
      run: () => setState(RECORD_DONE),
    });
    timeline.play(steps, () => setPlaying(false));
  }, [timeline]);

  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      play();
    }
  }, [seen, play]);

  return (
    <div ref={ref} className="island-fill">
      <RecordView
        locale={locale}
        state={state}
        control={
          <button
            type="button"
            className="demo-ctl"
            onClick={() => (playing ? timeline.skip() : play())}
          >
            {playing ? pick(record.skip, locale) : pick(record.replay, locale)}
          </button>
        }
      />
    </div>
  );
}
