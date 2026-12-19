// @ts-expect-error TS5097: The plain Node assets script resolves these files by extension.
import { en } from './en.ts';
// @ts-expect-error TS5097: The plain Node assets script resolves these files by extension.
import { pl } from './pl.ts';
import type { Locale } from './pages';

export const ogCopyKeys = {
  brand: 'nav.brand',
  line1: 'hero.line1',
  line2: 'hero.line2',
  sub: 'hero.eyebrow',
} as const;

export const ogCopy = Object.fromEntries(
  Object.entries({ en, pl }).map(([locale, messages]) => [
    locale,
    Object.fromEntries(
      Object.entries(ogCopyKeys).map(([field, key]) => {
        const [section, label] = key.split('.') as ['nav' | 'hero', string];
        const copy: Readonly<Record<string, string>> = messages[section];
        return [field, copy[label]!];
      }),
    ),
  ]),
) as Record<Locale, Record<keyof typeof ogCopyKeys, string>>;
