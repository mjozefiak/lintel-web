'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DICTATE_DONE,
  DictateView,
  FLAT_BARS,
  type DictateState,
} from '@/components/demos/DictateView';
import { dictate, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import { useInView } from '@/lib/demos/useInView';
import { useTimeline } from '@/lib/demos/useTimeline';

const WORD_MS = 320;
const IDLE: DictateState = {
  hud: 'ready',
  words: 0,
  heardDone: false,
  out: 0,
  bars: FLAT_BARS,
  seconds: 0,
};

function randomBars(): number[] {
  return Array.from({ length: 7 }, () => 1 + Math.floor(Math.random() * 4));
}

/** Starts dictating by itself when seen: words appear, the model cleans them, the text lands. */
export default function DictateDemo({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.55 });
  const timeline = useTimeline();
  const [state, setState] = useState<DictateState>(IDLE);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);
  const barTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const stopBars = useCallback(() => {
    clearInterval(barTimer.current);
    barTimer.current = undefined;
  }, []);
  useEffect(() => stopBars, [stopBars]);

  const play = useCallback(() => {
    const total = pick(dictate.raw, locale).split(' ').length;
    stopBars();
    setPlaying(true);
    setState({ ...IDLE, hud: 'listening' });
    barTimer.current = setInterval(() => setState((s) => ({ ...s, bars: randomBars() })), 130);
    const steps = Array.from({ length: total }, (_, k) => ({
      at: 400 + k * WORD_MS,
      run: () =>
        setState((s) => ({
          ...s,
          hud: 'listening',
          words: k + 1,
          seconds: Math.round((k + 1) * 0.45),
        })),
    }));
    const t = 400 + total * WORD_MS + 300;
    steps.push({
      at: t,
      run: () => {
        stopBars();
        setState((s) => ({ ...s, hud: 'cleaning', bars: FLAT_BARS, heardDone: true }));
      },
    });
    steps.push({
      at: t + 900,
      run: () => setState((s) => ({ ...s, hud: 'done', out: 2 })),
    });
    timeline.play(steps, () => {
      stopBars();
      setState({ ...DICTATE_DONE, words: total, out: 2 });
      setPlaying(false);
    });
  }, [locale, stopBars, timeline]);

  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      play();
    }
  }, [seen, play]);

  return (
    <div ref={ref} className="island-fill">
      <DictateView
        locale={locale}
        state={state}
        control={
          <button
            type="button"
            className="btn"
            onClick={() => (playing ? timeline.skip() : play())}
          >
            {playing
              ? pick(dictate.skip, locale)
              : state.out === 0
                ? pick(dictate.start, locale)
                : pick(dictate.replay, locale)}
          </button>
        }
      />
    </div>
  );
}
