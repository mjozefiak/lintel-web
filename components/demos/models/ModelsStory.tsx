'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';

/** The models that the story chooses, one after another, before the built-in one comes back. */
const STORY = ['writer-claude', 'writer-endpoint'] as const;
const BUILT_IN = 'writer-llama-cpp';

const radio = (demo: Element | null | undefined, id: string) =>
  demo?.querySelector<HTMLInputElement>(`input[value="${id}"]`);

/**
 * Plays the picker once when the settings picture comes into view: Claude is chosen, then your own endpoint,
 * then the built-in model again, which is the state that the server rendered. It only checks radios; the
 * picture follows them through CSS. A visitor who chooses first, or while it plays, takes its place and
 * keeps their choice. Where nothing may move there is nothing to control, so the button is only there while
 * motion is on.
 */
export default function ModelsStory({ skip, replay }: { skip: string; replay: string }) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const [playing, setPlaying] = useState(false);
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const root = () => box.current?.closest<HTMLElement>('[data-demo="models"]') ?? null;

  /** Sets the phase of the demo; while the story plays the picture's line is not read out. */
  const mark = useCallback((now: boolean) => {
    const demo = root();
    if (!demo) return;
    demo.dataset.phase = now ? 'playing' : 'done';
    demo.querySelector('.models-where')?.setAttribute('aria-live', now ? 'off' : 'polite');
    setPlaying(now);
  }, []);

  const choose = useCallback((id: string) => {
    const input = radio(root(), id);
    if (input) input.checked = true;
  }, []);

  const finish = useCallback(() => {
    stop.current();
    choose(BUILT_IN);
    mark(false);
  }, [choose, mark]);

  const play = useCallback(
    (threshold?: number) => {
      const picture = root()?.querySelector('.models-win');
      if (!picture) return;
      const beats: Beat[] = [
        [
          0,
          () => {
            choose(BUILT_IN);
            mark(true);
          },
        ],
        ...STORY.map((id, index): Beat => [index === 0 ? 900 : 1600, () => choose(id)]),
        [
          1600,
          () => {
            choose(BUILT_IN);
            mark(false);
          },
        ],
      ];
      stop.current();
      stop.current = playInView(picture, () => beats, { threshold });
    },
    [choose, mark],
  );

  useEffect(() => {
    const demo = root();
    // `change` comes from the visitor only, never from the story setting `checked`.
    const takeOver = () => {
      stop.current();
      mark(false);
    };
    demo?.addEventListener('change', takeOver);
    stop.current = startInOrder('demos', () => {
      // A choice made before the story could start is the visitor's, so it stays.
      if (radio(demo, BUILT_IN)?.checked) play();
    });
    return () => {
      demo?.removeEventListener('change', takeOver);
      stop.current();
    };
  }, [mark, play]);

  useEffect(
    () =>
      // A story that has begun and waits (half played) to come back into view cannot finish itself. One
      // that has never begun is in the final state already: it may still play when motion is back.
      watchMayMove(() => {
        if (!mayMove() && root()?.dataset.phase === 'playing') finish();
      }),
    [finish],
  );

  return (
    <div ref={box} className="models-controls">
      {controllable ? (
        playing ? (
          <ControlButton key="control" icon={<SkipIcon />} onClick={finish}>
            {skip}
          </ControlButton>
        ) : (
          <ControlButton key="control" icon={<ReplayIcon />} onClick={() => play(0)}>
            {replay}
          </ControlButton>
        )
      ) : null}
    </div>
  );
}
