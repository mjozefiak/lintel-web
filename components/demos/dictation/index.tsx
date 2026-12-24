import { dictation as en } from '@/content/en/dictation';
import { dictation as pl } from '@/content/pl/dictation';
import type { Locale } from '@/lib/i18n';
import type { FeatureParts } from '@/templates/feature';
import { DictationView } from './DictationView';
import { DictationIsland } from './Island';

const copy = { en: en.demo, pl: pl.demo };

/** The dictation demo with its caption, for the Dictation page and home. */
export function Dictation({ locale }: { locale: Locale }) {
  const text = copy[locale];
  return (
    <figure className="dict" aria-labelledby="cap-dictation">
      <DictationIsland locale={locale} copy={text}>
        <DictationView copy={text} />
      </DictationIsland>
      <figcaption id="cap-dictation">{text.caption}</figcaption>
    </figure>
  );
}

export const dictationParts: FeatureParts = {
  Demo: Dictation,
  pose: 'listening',
  compare: [
    'vs-wispr-flow',
    'vs-superwhisper',
    'vs-macwhisper',
    'vs-aqua-voice',
    'vs-apple-dictation',
    'vs-raycast',
  ],
};
