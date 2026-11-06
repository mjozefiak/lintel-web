import {
  notes as noteData,
  revisedHistory,
  type HistoryEntry,
  type NoteComment,
} from '@/content/demos';

export type Layer = 'notes' | 'transcript';
export type InspectorTab = 'comments' | 'history' | 'details';
export type CommentFilter = 'open' | 'resolved';
export type Tally = { revised: number; skipped: number; untouched: number };

export type NoteState = {
  comments: NoteComment[];
  revised: boolean;
  history: HistoryEntry[];
};

export type NotesState = {
  current: string;
  layer: Layer;
  tab: InspectorTab;
  filter: CommentFilter;
  hide: boolean;
  /** True while the agent rewrites: comments, the Revise button and block edits are blocked. */
  locked: boolean;
  progress: { done: number; total: number } | null;
  tally: Tally;
  report: Tally | null;
  popover: { block: string } | null;
  query: string;
  compare: Record<number, boolean>;
  nextId: number;
  notes: Record<string, NoteState>;
};

export type NotesAction =
  | { type: 'select'; id: string }
  | { type: 'layer'; layer: Layer }
  | { type: 'tab'; tab: InspectorTab }
  | { type: 'filter'; filter: CommentFilter }
  | { type: 'query'; query: string }
  | { type: 'openComment'; block: string }
  | { type: 'cancelComment' }
  | { type: 'addComment'; text: string; quote: string }
  | { type: 'toggleResolved'; id: number }
  | { type: 'toggleCompare'; index: number }
  | { type: 'toggleHide' }
  | { type: 'startRevise'; only?: number }
  | { type: 'reviseStep'; id: number; index: number; total: number }
  | { type: 'endRevise' };

export const COMMENT_TIME = '15:08';

export function initialNotesState(): NotesState {
  const notes: Record<string, NoteState> = {};
  for (const n of noteData) {
    notes[n.id] = {
      comments: n.comments.map((c) => ({ ...c })),
      revised: false,
      history: [...n.history],
    };
  }
  return {
    current: 'orch',
    layer: 'notes',
    tab: 'comments',
    filter: 'open',
    hide: false,
    locked: false,
    progress: null,
    tally: { revised: 0, skipped: 0, untouched: 0 },
    report: null,
    popover: null,
    query: '',
    compare: {},
    nextId: 100,
    notes,
  };
}

export function openComments(note: NoteState): NoteComment[] {
  return note.comments.filter((c) => c.status === 'open');
}

function patchNote(state: NotesState, id: string, next: Partial<NoteState>): NotesState {
  const note = state.notes[id];
  if (!note) return state;
  return { ...state, notes: { ...state.notes, [id]: { ...note, ...next } } };
}

function authorOf(noteId: string, blockId: string): string | undefined {
  return noteData.find((n) => n.id === noteId)?.blocks.find((b) => b.id === blockId)?.author;
}

export function notesReducer(state: NotesState, action: NotesAction): NotesState {
  const note = state.notes[state.current];
  switch (action.type) {
    case 'select':
      if (!state.notes[action.id]) return state;
      return { ...state, current: action.id, layer: 'notes', popover: null, compare: {} };
    case 'layer':
      return { ...state, layer: action.layer };
    case 'tab':
      return { ...state, tab: action.tab };
    case 'filter':
      return { ...state, filter: action.filter };
    case 'query':
      return { ...state, query: action.query };
    case 'openComment':
      if (state.locked || !action.block) return state;
      return { ...state, popover: { block: action.block }, tab: 'comments' };
    case 'cancelComment':
      return { ...state, popover: null };
    case 'addComment': {
      const text = action.text.trim();
      if (!note || !state.popover || state.locked || !text) return state;
      const comment: NoteComment = {
        id: state.nextId,
        block: state.popover.block,
        quote: action.quote,
        text,
        by: 'you',
        at: COMMENT_TIME,
        status: 'open',
      };
      return {
        ...patchNote(state, state.current, { comments: [comment, ...note.comments] }),
        popover: null,
        filter: 'open',
        nextId: state.nextId + 1,
      };
    }
    case 'toggleResolved': {
      if (!note) return state;
      return patchNote(state, state.current, {
        comments: note.comments.map((c) =>
          c.id === action.id ? { ...c, status: c.status === 'resolved' ? 'open' : 'resolved' } : c,
        ),
      });
    }
    case 'toggleCompare':
      return {
        ...state,
        compare: { ...state.compare, [action.index]: !state.compare[action.index] },
      };
    case 'toggleHide':
      return { ...state, hide: !state.hide };
    case 'startRevise': {
      if (!note || state.locked) return state;
      const targets = openComments(note).filter(
        (c) => action.only === undefined || c.id === action.only,
      );
      if (targets.length === 0) return state;
      return {
        ...state,
        locked: true,
        report: null,
        popover: null,
        progress: { done: 0, total: targets.length },
        tally: { revised: 0, skipped: 0, untouched: 0 },
      };
    }
    case 'reviseStep': {
      if (!note || !state.locked) return state;
      const comment = note.comments.find((c) => c.id === action.id);
      if (!comment) return state;
      const progress = { done: action.index + 1, total: action.total };
      // A block the visitor wrote is never rewritten: the comment is skipped, the block stays.
      if (authorOf(state.current, comment.block) === 'you') {
        return {
          ...patchNote(state, state.current, {
            comments: note.comments.map((c) =>
              c.id === comment.id ? { ...c, status: 'skipped' } : c,
            ),
          }),
          progress,
          tally: { ...state.tally, skipped: state.tally.skipped + 1 },
        };
      }
      const dated =
        comment.block === 'b7' &&
        !note.revised &&
        typeof comment.quote !== 'string' &&
        comment.quote[0] === 'Thu';
      if (dated) {
        return {
          ...patchNote(state, state.current, {
            revised: true,
            comments: note.comments.map((c) =>
              c.id === comment.id ? { ...c, status: 'resolved' } : c,
            ),
            history: [revisedHistory, ...note.history],
          }),
          progress,
          compare: {},
          tally: { ...state.tally, revised: state.tally.revised + 1 },
        };
      }
      return {
        ...patchNote(state, state.current, {
          comments: note.comments.map((c) => (c.id === comment.id ? { ...c, status: 'demo' } : c)),
        }),
        progress,
        tally: { ...state.tally, untouched: state.tally.untouched + 1 },
      };
    }
    case 'endRevise':
      if (!state.locked) return state;
      return { ...state, locked: false, progress: null, report: state.tally };
  }
}
