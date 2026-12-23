'use client';

import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';

const load = () => import('./ModelsStory');

/**
 * Loads the story of the picker when it is about to come into view. The picker itself is server HTML and is
 * never replaced, so a choice made before the script arrived stays. The empty box keeps the room of the
 * button.
 */
export function ModelsIsland({
  locale,
  skip,
  replay,
}: {
  locale: Locale;
  skip: string;
  replay: string;
}) {
  return (
    <LazyIsland name="models" locale={locale} trigger="view" load={load} props={{ skip, replay }}>
      <div className="models-controls" />
    </LazyIsland>
  );
}
