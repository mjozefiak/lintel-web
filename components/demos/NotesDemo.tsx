'use client';

import {
  useCallback,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { NotesView, reportText } from '@/components/demos/NotesView';
import { ui, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import {
  initialNotesState,
  notesReducer,
  openComments,
  type NotesAction,
} from '@/lib/notes/reducer';
import { useTimeline } from '@/lib/demos/useTimeline';

const STEP_MS = 900;
const FIRST_MS = 600;

/** The interactive hero window: comment a block, Revise, History + Compare, Hide content. */
export default function NotesDemo({ locale }: { locale: Locale }) {
  const uid = useId();
  const [state, dispatch] = useReducer(notesReducer, undefined, initialNotesState);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const timeline = useTimeline();
  const [flash, setFlash] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const announce = useCallback((text: string) => setAnnouncement(text), []);

  const flashStatus = useCallback((text: string) => {
    setFlash(text);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2200);
  }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const act = useCallback(
    (action: NotesAction) => {
      const current = stateRef.current;
      if (action.type === 'startRevise') {
        const note = current.notes[current.current];
        if (!note || current.locked) return;
        const targets = openComments(note).filter(
          (c) => action.only === undefined || c.id === action.only,
        );
        if (targets.length === 0) return;
        dispatch(action);
        timeline.play([
          ...targets.map((c, index) => ({
            at: FIRST_MS + index * STEP_MS,
            run: () => dispatch({ type: 'reviseStep', id: c.id, index, total: targets.length }),
          })),
          {
            at: FIRST_MS + targets.length * STEP_MS + 300,
            run: () => {
              dispatch({ type: 'endRevise' });
              // the last step ran at least 300 ms ago, so the ref holds the final tally
              announce(reportText(stateRef.current.tally, locale));
            },
          },
        ]);
        return;
      }
      if (action.type === 'addComment') announce(pick(ui.liveNew, locale));
      dispatch(action);
    },
    [announce, locale, timeline],
  );

  // Focus the comment field when the popover opens; give focus back when it closes.
  const popoverBlock = state.popover?.block ?? null;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (popoverBlock) {
      wasOpen.current = true;
      root.current
        ?.querySelector<HTMLTextAreaElement>('[data-popover-field]')
        ?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      const trigger = lastTrigger.current;
      if (trigger && root.current?.contains(trigger)) trigger.focus({ preventScroll: true });
    }
  }, [popoverBlock]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && stateRef.current.popover) {
      event.preventDefault();
      act({ type: 'cancelComment' });
      return;
    }
    // Shortcuts exist only while focus is inside the window, so they never touch the rest of the page.
    if ((event.metaKey || event.ctrlKey) && event.shiftKey) {
      if (event.code === 'KeyH') {
        event.preventDefault();
        act({ type: 'toggleHide' });
      } else if (event.code === 'KeyM') {
        event.preventDefault();
        lastTrigger.current = event.target as HTMLElement;
        act({ type: 'openComment', block: 'b2' });
      }
    }
  };

  return (
    <div
      ref={root}
      className="island-fill"
      onKeyDown={onKeyDown}
      // Safari does not focus a button on click, so remember what was clicked to give focus back.
      onClickCapture={(event) => {
        const button = (event.target as HTMLElement).closest('button');
        if (button && !button.closest('.pop')) lastTrigger.current = button;
      }}
    >
      <NotesView
        locale={locale}
        state={state}
        dispatch={act}
        flash={flash}
        uid={uid}
        onCopy={() => {
          flashStatus(pick(ui.copied, locale));
          announce(pick(ui.copied, locale));
        }}
      />
      <div className="sr" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
