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
 * cards arrive, and a pointer approves the mail, takes it back and approves it again. The other two
 * cards wait for the visitor. Skip goes to the end, Replay starts again. The visitor can approve and undo with the pointer and the keyboard at any time,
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
    // The window is taller than a small phone, which shows no more than this part of it under a title of two lines.
    (threshold = 0.2) => {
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
    // One whose focus came before this effect did not stop anything yet, so it is looked up here.
    stop.current = startInOrder('demos', () => {
      if (!box.current?.querySelector('.hero-cards')?.contains(document.activeElement)) play();
    });
    const waiting = timers.current;
    return () => {
      stop.current();
      motion.current?.cancel();
      for (const timer of waiting.values()) window.clearTimeout(timer);
    };
  }, [play]);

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
    const waiting = story.approved.length < CARDS.length;
    // There is a card to try once the story has made one.
    if (mode === 'story' || mode === 'undone') return story.cards === 0 || !waiting ? null : 'try';
    if (mode === 'approved' && waiting) return 'left';
    // The story ends with cards that wait, so the visitor is asked to try.
    if (mode === 'end' && waiting) return 'try';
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
      // Also while the story still waits to be seen: the focus may be what scrolls it into view.
      onCardFocus={takeOver}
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
