import '@/styles/demo-launcher.css';
import { launcher as en } from '@/content/en/launcher';
import { launcher as pl } from '@/content/pl/launcher';
import type { Locale } from '@/lib/i18n';
import type { FeatureParts } from '@/templates/feature';
import { LauncherIsland } from './Island';
import { LauncherFacts } from './LauncherFacts';
import { LauncherView } from './LauncherView';

const copy = { en: en.demo, pl: pl.demo };

/** The launcher demo with its caption and the measured facts, for the Launcher page and home. */
export function Launcher({ locale }: { locale: Locale }) {
  const { facts, ...text } = copy[locale];
  return (
    <div className="launch">
      <figure aria-labelledby="cap-launcher">
        <LauncherIsland locale={locale} copy={text}>
          <LauncherView copy={text} />
        </LauncherIsland>
        <figcaption id="cap-launcher">{text.caption}</figcaption>
      </figure>
      <LauncherFacts locale={locale} copy={facts} />
    </div>
  );
}

export const launcherParts: FeatureParts = { Demo: Launcher, pose: 'idle' };
