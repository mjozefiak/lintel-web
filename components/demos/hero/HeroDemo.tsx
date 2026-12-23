'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { ReplayIcon, SkipIcon } from '@/components/ui/icons';
import { playInView, type Beat } from '@/lib/sequence';
import { mayMove, watchMayMove } from '@/lib/visible';
import { fill, HeroView, type HeroMetas, type HeroCopy, type Hint } from './HeroView';
import { storyMotion, type StoryMotion } from './motion';
import {
  approve,
  CARDS,
  FINAL,
  LINES,
  reveal,
  settle,
  START,
  undo,
  UNDO_SECONDS,
  type Card,
  type Story,
} from './story';

/** Where the visitor stands: watching, after Skip, at the end, or after a click of their own. */
type Mode = 'story' | 'skipped' | 'end' | 'approved' | 'undone';

type Focus = { card: Card; to: 'approve' | 'undo' | 'done' };

/**
 * Plays the hero story once when it comes into view: the lines are read, the notes are written, the
 * cards arrive, and a pointer approves one, takes it back and approves all three. Skip goes to the end,
 * Replay starts again. The visitor can approve and undo with the pointer and the keyboard at any time,
 * which takes the story over. Every way out of the story ends in the state that the server rendered.
 */
export default function HeroDemo({
  copy,
  metas,
  id,
}: {
  copy: HeroCopy;
  metas: HeroMetas;
  id: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const motion = useRef<StoryMotion>(undefined);
  const timers = useRef(new Map<Card, number>());
  const running = useRef(false);
  const focus = useRef<Focus>(undefined);
  const [story, setStory] = useState<Story>(FINAL);
  const [mode, setMode] = useState<Mode>('end');
  const [announcement, setAnnouncement] = useState('');
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current.values()) window.clearTimeout(timer);
    timers.current.clear();
  }, []);

  const finish = useCallback(
    (next: Mode = 'end') => {
      stop.current();
      motion.current?.cancel();
      clearTimers();
      running.current = false;
      setStory(FINAL);
      setMode(next);
      setAnnouncement('');
    },
    [clearTimers],
  );

  const play = useCallback(
    (threshold?: number) => {
      const root = box.current;
      if (!root) return;
      const moves = (motion.current ??= storyMotion(root));
      const chips = { mail: copy.chipMail, cal: copy.chipCal, jira: copy.chipJira };
      const change = (next: (story: Story) => Story) => () => setStory(next);
      const press = (card: Card, button: 'approve' | 'undo', wait: number): Beat[] => [
        [wait, () => moves.point(card, button)],
        [
          600,
          () => {
            moves.click();
            setStory((now) => (button === 'approve' ? approve(now, card) : undo(now, card)));
          },
        ],
      ];
      const beats: Beat[] = [
        [
          0,
          () => {
            moves.cancel();
            clearTimers();
            running.current = true;
            setStory(START);
            setMode('story');
            setAnnouncement('');
          },
        ],
        ...Array.from({ length: LINES }, (_, i): Beat => [
          i === 0 ? 400 : 500,
          change((now) => ({ ...now, lines: i + 1 })),
        ]),
        [700, change((now) => ({ ...now, step: 'think' }))],
        [1000, change((now) => ({ ...now, step: 'act' }))],
        ...CARDS.flatMap((card, i): Beat[] => [
          [
            250,
            () => {
              setStory((now) => ({ ...now, lit: card }));
              moves.fly(card, chips[card]);
            },
          ],
          [600, change((now) => ({ ...now, cards: i + 1 }))],
          [250, change((now) => ({ ...now, lit: null }))],
        ]),
        [400, change((now) => ({ ...now, step: 'review' }))],
        // The mail is approved, taken back and approved again, so that Undo is seen once.
        ...press('mail', 'approve', 400),
        ...press('mail', 'undo', 700),
        ...press('mail', 'approve', 600),
        ...press('cal', 'approve', 450),
        ...press('jira', 'approve', 450),
        [
          700,
          () => {
            moves.cancel();
            running.current = false;
            setStory(FINAL);
            setMode('end');
          },
        ],
      ];
      stop.current();
      stop.current = playInView(root, () => beats, { threshold });
    },
    [clearTimers, copy],
  );

  useEffect(() => {
    // A visitor who presses a button first takes the place of the story that plays by itself.
    stop.current = startInOrder('demos', () => play());
    const waiting = timers.current;
    return () => {
      stop.current();
      motion.current?.cancel();
      for (const timer of waiting.values()) window.clearTimeout(timer);
    };
  }, [play]);

  useEffect(
    () =>
      // A story that has begun and waits (half played) for the demo to come back into view cannot
      // finish itself. One that has never begun is still in the final state the server rendered: motion
      // stopping leaves it to play later, when motion is back and the demo is in view. What the visitor
      // did with the cards is theirs and stays.
      watchMayMove(() => {
        if (!mayMove() && running.current) finish();
      }),
    [finish],
  );

  useLayoutEffect(() => {
    const next = focus.current;
    if (!next) return;
    focus.current = undefined;
    box.current?.querySelector<HTMLElement>(`[data-card="${next.card}"] .hero-${next.to}`)?.focus();
  }, [story]);

  /** The visitor takes the story over: it stops, and everything it would still show is there. */
  const takeOver = useCallback(() => {
    stop.current();
    motion.current?.cancel();
    if (!running.current) return;
    running.current = false;
    setStory(reveal);
    setMode('undone');
  }, []);

  const onApprove = (card: Card, had: boolean) => {
    takeOver();
    if (had) focus.current = { card, to: 'undo' };
    setStory((now) => approve(reveal(now), card));
    setMode('approved');
    const left = CARDS.filter((other) => other !== card && !story.approved.includes(other)).length;
    setAnnouncement(left ? fill(copy.hintLeft, left) : copy.countAll);
    window.clearTimeout(timers.current.get(card));
    timers.current.set(
      card,
      window.setTimeout(() => {
        timers.current.delete(card);
        const button = box.current?.querySelector(`[data-card="${card}"] .hero-undo`);
        if (button && button === document.activeElement) focus.current = { card, to: 'done' };
        setStory((now) => settle(now, card));
      }, UNDO_SECONDS[card] * 1000),
    );
  };

  const onUndo = (card: Card, had: boolean) => {
    takeOver();
    window.clearTimeout(timers.current.get(card));
    timers.current.delete(card);
    if (had) focus.current = { card, to: 'approve' };
    setStory((now) => undo(reveal(now), card));
    setMode('undone');
    const left = CARDS.filter((other) => other === card || !story.approved.includes(other)).length;
    setAnnouncement(fill(copy.countReview, left));
  };

  const hint: Hint | null = (() => {
    if (mode === 'story' || mode === 'undone') return story.approved.length === 3 ? null : 'try';
    if (mode === 'approved' && story.approved.length < CARDS.length) return 'left';
    // These two name Replay, which is only there where motion is allowed.
    if (!controllable) return null;
    return mode === 'skipped' ? 'skipped' : 'done';
  })();

  return (
    <HeroView
      copy={copy}
      metas={metas}
      id={id}
      story={story}
      interactive
      running={mode === 'story'}
      hint={hint}
      announcement={announcement}
      ref={box}
      onApprove={onApprove}
      onUndo={onUndo}
      onCardFocus={() => {
        if (running.current) takeOver();
      }}
      controls={
        controllable ? (
          mode === 'story' ? (
            <ControlButton key="control" icon={<SkipIcon />} onClick={() => finish('skipped')}>
              {copy.skip}
            </ControlButton>
          ) : (
            <ControlButton key="control" icon={<ReplayIcon />} onClick={() => play(0)}>
              {copy.replay}
            </ControlButton>
          )
        ) : null
      }
    />
  );
}
