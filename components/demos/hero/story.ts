/** What the hero story shows at one moment, and how long Undo stays. No React and no DOM here. */

export type Card = 'mail' | 'cal' | 'jira';
export const CARDS: readonly Card[] = ['mail', 'cal', 'jira'];
export const LINES = 5;

/**
 * How long Undo stays after the visitor approves a card, in seconds: claim `actions-undo` and the spec,
 * "Feature pages". Mail has 10, a ticket and an event with guests have 6. The invite has guests.
 */
export const UNDO_SECONDS: Readonly<Record<Card, number>> = { mail: 10, cal: 6, jira: 6 };

export type Story = Readonly<{
  /** Recording, writing the notes, finding the actions, then the cards are there to review. */
  step: 'rec' | 'think' | 'act' | 'review';
  lines: number;
  cards: number;
  approved: readonly Card[];
  /** Approved cards whose Undo window has passed. */
  settled: readonly Card[];
  /** The card whose sentence is marked in the transcript. */
  lit: Card | null;
}>;

/**
 * The state the server renders and the story ends in: everything has happened, the mail is approved and
 * the other two cards wait for a click, so it is clear who decides.
 */
export const FINAL: Story = {
  step: 'review',
  lines: LINES,
  cards: CARDS.length,
  approved: ['mail'],
  settled: [],
  lit: null,
};

export const START: Story = {
  step: 'rec',
  lines: 0,
  cards: 0,
  approved: [],
  settled: [],
  lit: null,
};

export const phaseOf = ({ step, approved }: Story) =>
  step !== 'review' ? step : approved.length === CARDS.length ? 'done' : 'ready';

export type Phase = ReturnType<typeof phaseOf>;

export const approve = (story: Story, card: Card): Story =>
  story.approved.includes(card) ? story : { ...story, approved: [...story.approved, card] };

export const undo = (story: Story, card: Card): Story => ({
  ...story,
  approved: story.approved.filter((other) => other !== card),
  settled: story.settled.filter((other) => other !== card),
});

export const settle = (story: Story, card: Card): Story =>
  story.approved.includes(card) && !story.settled.includes(card)
    ? { ...story, settled: [...story.settled, card] }
    : story;

/** Everything on screen at once, keeping what is approved. The visitor takes the story over. */
export const reveal = (story: Story): Story => ({
  ...story,
  step: 'review',
  lines: LINES,
  cards: CARDS.length,
  lit: null,
});
