'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';
import {
  LauncherView,
  type LauncherCopy,
  type LauncherKey,
  type LauncherPhase,
} from './LauncherView';

const characters = (box: Element) => [...box.querySelectorAll('[data-part="query"] .c')];
const show = (nodes: readonly Element[]) => nodes.forEach((node) => node.classList.remove('h'));
const hide = (nodes: readonly Element[]) => nodes.forEach((node) => node.classList.add('h'));

/**
 * Plays the search once when it comes into view: the query is typed, the files appear, the Down arrow
 * moves to the second one and Return opens it. Skip goes to the end, Replay starts again. Every way out
 * ends in the state that the server rendered. Where nothing may move there is nothing to control, so the
 * buttons are only there while motion is on.
 */
export default function LauncherDemo({ copy }: { copy: LauncherCopy }) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const [phase, setPhase] = useState<LauncherPhase>('done');
  const [selected, setSelected] = useState(0);
  const [pressed, setPressed] = useState<LauncherKey>();
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const finish = useCallback(() => {
    stop.current();
    if (box.current) show(characters(box.current));
    setSelected(0);
    setPressed(undefined);
    setPhase('done');
  }, []);

  const play = useCallback((threshold?: number) => {
    const root = box.current;
    if (!root) return;
    const query = characters(root);
    const beats: Beat[] = [
      [
        0,
        () => {
          hide(query);
          setSelected(0);
          setPressed(undefined);
          setPhase('type');
        },
      ],
      ...query.map((character, index): Beat => [index === 0 ? 500 : 110, () => show([character])]),
      [300, () => setPhase('walk')],
      [
        900,
        () => {
          setPressed('next');
          setSelected(1);
        },
      ],
      [200, () => setPressed(undefined)],
      [900, () => setPressed('open')],
      [200, () => setPressed(undefined)],
      [
        700,
        () => {
          setSelected(0);
          setPhase('done');
        },
      ],
    ];
    stop.current();
    stop.current = playInView(root, () => beats, { threshold });
  }, []);

  useEffect(() => {
    // A visitor who presses a button first takes the place of the story that plays by itself.
    stop.current = startInOrder('demos', () => play());
    return () => stop.current();
  }, [play]);

  useEffect(
    () =>
      // A story that has begun and waits (half played) for the demo to come back into view cannot
      // finish itself. One that has never begun is still in the final state the server rendered: motion
      // stopping leaves it to play later, when motion is back and the demo is in view.
      watchMayMove(() => {
        if (!mayMove() && box.current?.dataset.phase !== 'done') finish();
      }),
    [finish],
  );

  return (
    <LauncherView
      copy={copy}
      phase={phase}
      selected={selected}
      pressed={pressed}
      ref={box}
      controls={
        controllable ? (
          phase === 'done' ? (
            <ControlButton key="control" icon={<ReplayIcon />} onClick={() => play(0)}>
              {copy.replay}
            </ControlButton>
          ) : (
            <ControlButton key="control" icon={<SkipIcon />} onClick={finish}>
              {copy.skip}
            </ControlButton>
          )
        ) : null
      }
    />
  );
}
