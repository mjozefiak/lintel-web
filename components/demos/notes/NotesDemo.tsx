'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';
import { NotesView, type NotesCopy, type NotesPhase, type NotesTab } from './NotesView';

const TABS: readonly NotesTab[] = ['notes', 'transcript'];
const clearLit = (root: Element | null) =>
  root?.querySelectorAll('[data-lit]').forEach((node) => node.removeAttribute('data-lit'));
const light = (root: Element, node: Element | null) => {
  clearLit(root);
  node?.setAttribute('data-lit', '');
};

/**
 * Plays the notes once when it comes into view: the Transcript tab opens, its lines are read in turn,
 * and the Notes tab comes back with the decision and the next step. Skip goes to the end, Replay
 * starts again, and the two tabs work with the pointer and the keyboard at any time (ArrowLeft,
 * ArrowRight, Home and End move between them). Choosing a tab or going into a panel takes the story
 * over: it would hide the panel that has the focus. Every other way out ends in the state that the
 * server rendered. Where nothing may move there is nothing to control, so the
 * buttons are only there while motion is on.
 */
export default function NotesDemo({ copy }: { copy: NotesCopy }) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const [phase, setPhase] = useState<NotesPhase>('done');
  const [tab, setTab] = useState<NotesTab>('notes');
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const finish = useCallback(() => {
    stop.current();
    clearLit(box.current);
    setTab('notes');
    setPhase('done');
  }, []);

  const play = useCallback((threshold?: number) => {
    const root = box.current;
    if (!root) return;
    const lines = [...root.querySelectorAll('[data-pane="transcript"] [data-lit-target]')];
    const decision = root.querySelector('[data-lit-target="decision"]');
    const step = root.querySelector('[data-lit-target="step"]');
    const beats: Beat[] = [
      [
        0,
        () => {
          clearLit(root);
          setTab('transcript');
          setPhase('transcript');
        },
      ],
      ...lines.map((line, index): Beat => [index === 0 ? 700 : 320, () => light(root, line)]),
      [
        900,
        () => {
          clearLit(root);
          setTab('notes');
          setPhase('notes');
        },
      ],
      [500, () => light(root, decision)],
      [700, () => light(root, step)],
      [
        700,
        () => {
          clearLit(root);
          setPhase('done');
        },
      ],
    ];
    stop.current();
    stop.current = playInView(root, () => beats, { threshold });
  }, []);

  useEffect(() => {
    // A visitor who picks a tab or goes into a panel first takes the place of the story that plays by
    // itself. One who was in the panel before this effect did not stop anything yet.
    stop.current = startInOrder('demos', () => {
      if (!box.current?.querySelector('.notes-panes')?.contains(document.activeElement)) play();
    });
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

  const choose = useCallback((next: NotesTab) => {
    stop.current();
    clearLit(box.current);
    setPhase('done');
    setTab(next);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const buttons = [
      ...(event.currentTarget
        .closest('[role="tablist"]')
        ?.querySelectorAll<HTMLButtonElement>('button') ?? []),
    ];
    const next = {
      ArrowRight: (index + 1) % buttons.length,
      ArrowLeft: (index - 1 + buttons.length) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(TABS[next]!);
    buttons[next]?.focus();
  };

  return (
    <NotesView
      copy={copy}
      phase={phase}
      tab={tab}
      ref={box}
      onSelect={choose}
      onKeyDown={onKeyDown}
      onPaneFocus={() => choose(tab)}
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
