import { Soon } from '@/components/ui/Soon';
import { catalog, catalogBadge, catalogClaim } from '@/content/catalog';
import { catalogBadges as enBadges } from '@/content/en';
import { meetingActions as en } from '@/content/en/meeting-actions';
import { catalogBadges as plBadges } from '@/content/pl';
import { meetingActions as pl } from '@/content/pl/meeting-actions';
import { shellText } from '@/content/nav';
import type { Locale } from '@/lib/i18n';
import { pendingUnder } from '@/lib/soon';
import type { FeatureParts } from '@/templates/feature';
import { HeroView, type HeroMetas } from './HeroView';
import { HeroIsland } from './Island';

const copy = { en: en.demo, pl: pl.demo };
const badgeLabels = { en: enBadges, pl: plBadges };

/** A line of a card that starts with a catalogue product, shown with the badge of its route. */
function meta(locale: Locale, id: string, text: string) {
  const entry = catalog.find((candidate) => candidate.id === id);
  if (!entry) throw new Error(`content/catalog.ts has no product ${id}`);
  const route = catalogBadge(entry, catalogClaim(entry).status);
  const name = locale === 'pl' ? (entry.polishName ?? entry.name) : entry.name;
  if (!text.startsWith(name)) throw new Error(`"${text}" does not start with ${name}`);
  return (
    <>
      <span>
        {name}
        <span className="catalog-badge" data-route={route}>
          {badgeLabels[locale][route]}
        </span>
      </span>
      {text.slice(name.length)}
    </>
  );
}

/**
 * The hero story with its caption, for the Meeting actions page and home. A page that shows it twice
 * gives each its own `id`.
 */
export function HeroStory({ locale, id = 'hero-story' }: { locale: Locale; id?: string }) {
  const text = copy[locale];
  const metas: HeroMetas = {
    cal: meta(locale, 'actions-connector-google-calendar', text.calMeta),
    jira: meta(locale, 'actions-connector-jira', text.jiraMeta),
  };
  return (
    <figure className="hero-story" aria-labelledby={`${id}-caption`}>
      {/* Server HTML outside the island, on the window: there without a script, and in every phase. */}
      <Soon
        locale={locale}
        claims={pendingUnder('pages.meeting-actions.demo')}
        about={shellText.soonFollowUps[locale]}
      />
      <HeroIsland locale={locale} copy={text} metas={metas} id={id}>
        <HeroView copy={text} metas={metas} id={id} />
      </HeroIsland>
      <figcaption className="sr" id={`${id}-caption`}>
        {text.caption}
      </figcaption>
    </figure>
  );
}

export const meetingActionsParts: FeatureParts = {
  Demo: HeroStory,
  pose: 'acting',
  compare: ['vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback'],
};
