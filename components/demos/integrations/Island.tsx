'use client';

import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';

const loadStrip = () => import('./StripControl');
const loadStory = () => import('./ConnectStory');

/**
 * Loads the script of the strip when it is about to come into view. The strip itself is server HTML and is
 * never replaced; until the script runs it stands still. The empty box lies over the strip.
 */
export function StripIsland({
  locale,
  pause,
  resume,
}: {
  locale: Locale;
  pause: string;
  resume: string;
}) {
  return (
    <LazyIsland
      name="integrations-strip"
      locale={locale}
      trigger="view"
      load={loadStrip}
      props={{ pause, resume }}
    >
      <div className="int-strip-control" />
    </LazyIsland>
  );
}

/** Loads the story of the connections. The empty box keeps the room of the button. */
export function ConnectIsland({
  locale,
  skip,
  replay,
}: {
  locale: Locale;
  skip: string;
  replay: string;
}) {
  return (
    <LazyIsland
      name="integrations-connect"
      locale={locale}
      trigger="view"
      load={loadStory}
      props={{ skip, replay }}
    >
      <div className="int-controls" />
    </LazyIsland>
  );
}
