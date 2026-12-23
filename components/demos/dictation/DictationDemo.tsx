'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';
import { DictationView, type DictationCopy, type Phase } from './DictationView';

/** The characters of one part of the demo. They are hidden and shown with the class `h` (`SplitText`). */
const characters = (box: Element, part: 'heard' | 'result') => [
  ...box.querySelectorAll(`[data-part="${part}"] .c`),
];
const show = (nodes: readonly Element[]) => nodes.forEach((node) => node.classList.remove('h'));
const hide = (nodes: readonly Element[]) => nodes.forEach((node) => node.classList.add('h'));

/** Shows `nodes` a few at a time. */
function reveal(nodes: readonly Element[], count: number, wait: number): Beat[] {
  const beats: Beat[] = [];
  for (let i = 0; i < nodes.length; i += count)
    beats.push([wait, () => show(nodes.slice(i, i + count))]);
  return beats;
}

/**
 * Plays the dictation once when it comes into view: the words are heard, tidied and typed. Skip goes to
 * the end, Replay starts again, and the visitor can hold the shortcut to talk at their own pace. Every way
 * out ends in the state that the server rendered. Where nothing may move there is nothing to control, so
 * the buttons are only there while motion is on.
 */
export default function DictationDemo({ copy }: { copy: DictationCopy }) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const holding = useRef(false);
  const [phase, setPhase] = useState<Phase>('done');
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const finish = useCallback(() => {
    stop.current();
    if (box.current) show([...box.current.querySelectorAll('.c')]);
    setPhase('done');
  }, []);

  const play = useCallback((part: 'all' | 'listen' | 'answer', threshold?: number) => {
    const root = box.current;
    if (!root) return;
    const heard = characters(root, 'heard');
    const result = characters(root, 'result');
    const listen: Beat[] = [
      [
        0,
        () => {
          hide([...heard, ...result]);
          setPhase('listen');
        },
      ],
      ...reveal(heard, 2, 42),
    ];
    const answer: Beat[] = [
      [
        350,
        () => {
          // A very short press lets go before `listen` has begun, so nothing has hidden the result yet.
          hide(result);
          show(heard);
          setPhase('tidy');
        },
      ],
      [1250, () => setPhase('type')],
      ...reveal(result, 3, 28),
      [300, () => setPhase('done')],
    ];
    const beats = { listen, answer, all: [...listen, ...answer] }[part];
    stop.current();
    stop.current = playInView(root, () => beats, { threshold });
  }, []);

  useEffect(() => {
    // A visitor who presses a button first takes the place of the story that plays by itself.
    stop.current = startInOrder('demos', () => play('all'));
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

  const hold = () => {
    if (holding.current) return;
    holding.current = true;
    const events = ['pointerup', 'pointercancel', 'keyup', 'blur'] as const;
    const release = () => {
      for (const event of events) window.removeEventListener(event, release);
      holding.current = false;
      if (mayMove()) play('answer', 0);
      else finish();
    };
    for (const event of events) window.addEventListener(event, release);
    play('listen', 0);
  };

  return (
    <DictationView
      copy={copy}
      phase={phase}
      ref={box}
      controls={
        controllable ? (
          <>
            <button
              className="dict-talk"
              type="button"
              aria-pressed={phase === 'listen'}
              onPointerDown={(event) => {
                if (event.button === 0) hold();
              }}
              onKeyDown={(event) => {
                if (event.key !== ' ' && event.key !== 'Enter') return;
                // No click follows, so only assistive technology, which cannot hold, sends one.
                event.preventDefault();
                if (!event.repeat) hold();
              }}
              onKeyUp={(event) => event.preventDefault()}
              onClick={(event) => {
                if (event.detail === 0) play('all', 0);
              }}
              onContextMenu={(event) => event.preventDefault()}
            >
              <kbd>{copy.shortcut}</kbd> {copy.hold}
            </button>
            {phase === 'done' ? (
              <ControlButton key="control" icon={<ReplayIcon />} onClick={() => play('all', 0)}>
                {copy.replay}
              </ControlButton>
            ) : (
              <ControlButton key="control" icon={<SkipIcon />} onClick={finish}>
                {copy.skip}
              </ControlButton>
            )}
          </>
        ) : null
      }
    />
  );
}
