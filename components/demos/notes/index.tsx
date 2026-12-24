import { meetingNotes as en } from '@/content/en/meeting-notes';
import { meetingNotes as pl } from '@/content/pl/meeting-notes';
import type { Locale } from '@/lib/i18n';
import type { FeatureParts } from '@/templates/feature';
import { NotesView } from './NotesView';
import { NotesIsland } from './Island';

const copy = { en: en.demo, pl: pl.demo };

/** The meeting notes demo with its caption, for the Meeting notes page and home. */
export function Notes({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <figure className="notes" aria-labelledby="cap-meeting-notes">
      <NotesIsland locale={locale} copy={text}>
        <NotesView copy={text} />
      </NotesIsland>
      <figcaption id="cap-meeting-notes">{text.caption}</figcaption>
    </figure>
  );
}

export const notesParts: FeatureParts = {
  Demo: Notes,
  pose: 'thinking',
  compare: ['vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback'],
};
