'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';

const boxes = (demo: Element | null | undefined) => [
  ...(demo?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []),
];
/** The connections of the story are the ones that the server rendered as made. */
const story = (demo: Element | null | undefined) =>
  boxes(demo).filter((input) => input.defaultChecked);
const untouched = (demo: Element | null | undefined) =>
  boxes(demo).every((input) => input.checked === input.defaultChecked);

/**
 * Plays the connections once when they come into view: the three of the picture start unconnected and are
 * connected one after another, which leaves the state that the server rendered. It only checks boxes; the
 * words on the cards follow them through CSS. A visitor who presses a card first, or while it plays, takes
 * its place and keeps their choice. Where nothing may move there is nothing to control, so the button is
 * only there while motion is on.
 */
export default function ConnectStory({ skip, replay }: { skip: string; replay: string }) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const [playing, setPlaying] = useState(false);
  // Where motion stops, `playInView` itself ends the story in its final state, also off screen.
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const root = () => box.current?.closest<HTMLElement>('[data-demo="integrations"]') ?? null;

  const mark = useCallback((now: boolean) => {
    const demo = root();
    if (demo) demo.dataset.phase = now ? 'playing' : 'done';
    setPlaying(now);
  }, []);

  const finish = () => {
    stop.current();
    for (const input of story(root())) input.checked = true;
    mark(false);
  };

  const play = useCallback(
    (threshold: number, whole = false) => {
      const inputs = story(root());
      // The lowest of the three cards: when it is in view, the others are too. On a small phone it is below
      // the screen when the visitor presses Replay above them, so then any part of the group will do.
      const card = inputs.at(-1)?.closest(whole ? '.int-group' : '.int-card');
      if (!card) return;
      const beats: Beat[] = [
        [
          0,
          () => {
            for (const input of inputs) input.checked = false;
            mark(true);
          },
        ],
        ...inputs.map((input): Beat => [900, () => void (input.checked = true)]),
        [900, () => mark(false)],
      ];
      stop.current();
      stop.current = playInView(card, () => beats, { threshold });
    },
    [mark],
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
      if (untouched(demo)) play(0.6);
    });
    return () => {
      demo?.removeEventListener('change', takeOver);
      stop.current();
    };
  }, [mark, play]);

  return (
    <div ref={box} className="int-controls">
      {controllable ? (
        playing ? (
          <ControlButton key="control" icon={<SkipIcon />} onClick={finish}>
            {skip}
          </ControlButton>
        ) : (
          <ControlButton key="control" icon={<ReplayIcon />} onClick={() => play(0, true)}>
            {replay}
          </ControlButton>
        )
      ) : null}
    </div>
  );
}
