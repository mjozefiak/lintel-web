// @ts-expect-error TS5097: The plain Node assets script resolves these files by extension.
import { en } from './en.ts';
// @ts-expect-error TS5097: The plain Node assets script resolves these files by extension.
import { pl } from './pl.ts';

export const ogCopy = Object.fromEntries(
  Object.entries({ en, pl }).map(([locale, { hero, nav }]) => [
    locale,
    { brand: nav.brand, line1: hero.line1, line2: hero.line2, sub: hero.eyebrow },
  ]),
);
