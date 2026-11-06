import { describe, expect, it } from 'vitest';
import {
  initialNotesState,
  notesReducer,
  openComments,
  type NotesAction,
  type NotesState,
} from '@/lib/notes/reducer';

function run(actions: NotesAction[], from: NotesState = initialNotesState()): NotesState {
  return actions.reduce(notesReducer, from);
}
const orch = (s: NotesState) => {
  const note = s.notes['orch'];
  if (!note) throw new Error('missing note');
  return note;
};

describe('notes reducer', () => {
  it('starts on the first note with two open comments', () => {
    const s = initialNotesState();
    expect(s.current).toBe('orch');
    expect(openComments(orch(s))).toHaveLength(2);
  });

  it('selecting a note resets the layer, the popover and the comparisons', () => {
    const s = run([
      { type: 'layer', layer: 'transcript' },
      { type: 'openComment', block: 'b2' },
      { type: 'toggleCompare', index: 0 },
      { type: 'select', id: 'call' },
    ]);
    expect(s).toMatchObject({ current: 'call', layer: 'notes', popover: null, compare: {} });
  });

  it('adds a comment from the popover, newest first, and closes the popover', () => {
    const s = run([
      { type: 'openComment', block: 'b2' },
      { type: 'addComment', text: '  Name the owner  ', quote: 'The team agreed' },
    ]);
    const first = orch(s).comments[0];
    expect(first).toMatchObject({ text: 'Name the owner', block: 'b2', status: 'open', by: 'you' });
    expect(s.popover).toBeNull();
    expect(openComments(orch(s))).toHaveLength(3);
  });

  it('ignores an empty comment and a comment without an open popover', () => {
    const before = initialNotesState();
    expect(run([{ type: 'addComment', text: 'x', quote: 'q' }])).toEqual(before);
    const empty = run([
      { type: 'openComment', block: 'b2' },
      { type: 'addComment', text: '   ', quote: 'q' },
    ]);
    expect(empty.popover).toEqual({ block: 'b2' });
    expect(orch(empty).comments).toHaveLength(3);
  });

  it('revise skips a comment on a block you wrote and rewrites the dated task', () => {
    const s = run([
      { type: 'startRevise' },
      { type: 'reviseStep', id: 1, index: 0, total: 2 },
      { type: 'reviseStep', id: 2, index: 1, total: 2 },
      { type: 'endRevise' },
    ]);
    const note = orch(s);
    expect(note.comments.find((c) => c.id === 1)?.status).toBe('skipped');
    expect(note.comments.find((c) => c.id === 2)?.status).toBe('resolved');
    expect(note.revised).toBe(true);
    expect(note.history[0]?.by).toBe('ai');
    expect(note.history[0]?.at).toBe('15:10');
    expect(s.report).toEqual({ revised: 1, skipped: 1, untouched: 0 });
    expect(s.locked).toBe(false);
  });

  it('marks a comment on an AI block that the demo cannot rewrite as untouched', () => {
    const s = run([
      { type: 'openComment', block: 'b2' },
      { type: 'addComment', text: 'Shorter please', quote: 'x' },
      { type: 'startRevise', only: 100 },
      { type: 'reviseStep', id: 100, index: 0, total: 1 },
      { type: 'endRevise' },
    ]);
    expect(orch(s).comments.find((c) => c.id === 100)?.status).toBe('demo');
    expect(s.report).toEqual({ revised: 0, skipped: 0, untouched: 1 });
  });

  it('locks the window while the agent writes', () => {
    const locked = run([{ type: 'startRevise' }]);
    expect(locked.locked).toBe(true);
    expect(locked.progress).toEqual({ done: 0, total: 2 });
    // no comment, no second revise, no step for an unknown comment
    expect(notesReducer(locked, { type: 'openComment', block: 'b2' })).toEqual(locked);
    expect(notesReducer(locked, { type: 'startRevise' })).toEqual(locked);
    expect(notesReducer(locked, { type: 'reviseStep', id: 999, index: 0, total: 2 })).toEqual(
      locked,
    );
  });

  it('does nothing when there is no open comment to revise', () => {
    const s = run([{ type: 'select', id: 'call' }]);
    expect(notesReducer(s, { type: 'startRevise' })).toEqual(s);
  });

  it('a revise step outside a revise run is ignored', () => {
    const s = initialNotesState();
    expect(notesReducer(s, { type: 'reviseStep', id: 2, index: 0, total: 1 })).toEqual(s);
    expect(notesReducer(s, { type: 'endRevise' })).toEqual(s);
  });

  it('resolving and reopening toggles the status', () => {
    const resolved = run([{ type: 'toggleResolved', id: 1 }]);
    expect(orch(resolved).comments.find((c) => c.id === 1)?.status).toBe('resolved');
    const reopened = notesReducer(resolved, { type: 'toggleResolved', id: 1 });
    expect(orch(reopened).comments.find((c) => c.id === 1)?.status).toBe('open');
  });

  it('hide content toggles', () => {
    expect(run([{ type: 'toggleHide' }]).hide).toBe(true);
    expect(run([{ type: 'toggleHide' }, { type: 'toggleHide' }]).hide).toBe(false);
  });
});
