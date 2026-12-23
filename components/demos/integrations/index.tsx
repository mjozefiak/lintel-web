import { CatalogItem } from '@/components/ui/CatalogItem';
import { WebhookIcon } from '@/components/ui/icons';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { Soon } from '@/components/ui/Soon';
import {
  catalog,
  catalogClaim,
  catalogRoute,
  integrationGroups,
  type CatalogProduct,
} from '@/content/catalog';
import { integrations as en } from '@/content/en/integrations';
import { integrations as pl } from '@/content/pl/integrations';
import type { Locale } from '@/lib/i18n';
import { pendingClaims, pendingKey } from '@/lib/soon';
import { ConnectIsland, StripIsland } from './Island';

const copy = { en: en.demo, pl: pl.demo };

export { integrationGroups };
export type IntegrationGroup = (typeof integrationGroups)[number];

/** Every name of the page, in the order of the catalogue. */
export const integrationProducts = catalog.filter((product) =>
  (integrationGroups as readonly string[]).includes(product.group),
);

const routeOf = (product: CatalogProduct) => catalogRoute(product, catalogClaim(product).status);

/** A card with a control to connect it. A call app records; a coming name has nothing to connect. */
export const canConnect = (product: CatalogProduct) =>
  (product.group === 'cards' || product.group === 'automations') && routeOf(product) !== 'coming';

/** The connections that the picture shows as made. The story makes them one after another. */
export const connectedInPicture: readonly string[] = [
  'actions-connector-gmail',
  'actions-connector-google-calendar',
  'actions-connector-calendar-mac',
];

/** The names that move in the strip: what can be connected and has a mark. The lists below hold them all. */
export const stripProducts = integrationProducts.filter(
  (product) => canConnect(product) && product.logo,
);

const nameOf = (product: CatalogProduct, locale: Locale) =>
  locale === 'pl' ? (product.polishName ?? product.name) : product.name;

const logos = [
  ...integrationProducts.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : [])),
  ...stripProducts.map((product) => ({ slug: product.logo![0], variant: 'mono' as const })),
];

/** The claims behind the sign of one group: those of its heading, of its descriptions and of its names. */
function groupClaims(group: IntegrationGroup) {
  const products = integrationProducts.filter((product) => product.group === group);
  return [
    ...new Set([
      ...(group === 'cards' ? pendingKey('pages.integrations.demo.followups') : []),
      ...pendingKey(...products.map(({ id }) => `pages.integrations.demo.about.${id}`)),
      ...pendingClaims(products.map(({ id }) => id)),
    ]),
  ];
}

function Card({ product, locale }: { product: CatalogProduct; locale: Locale }) {
  const text = copy[locale];
  const about = (text.about as Readonly<Record<string, string>>)[product.id];
  return (
    <>
      {product.logo || product.group === 'also' ? null : (
        <span className="int-glyph" aria-hidden="true">
          <WebhookIcon />
        </span>
      )}
      <CatalogItem product={product} locale={locale} how />
      {about ? <p className="int-about">{about}</p> : null}
      {canConnect(product) ? (
        // A real checkbox, so it works without a script; the word on it follows its state.
        <label className="int-connect" data-preview={product.notInRelease ? '' : undefined}>
          <input
            type="checkbox"
            name="connect"
            value={product.id}
            aria-label={text.connectName.replace('{name}', nameOf(product, locale))}
            aria-describedby={product.notInRelease ? `int-${product.group}-soon` : undefined}
            defaultChecked={connectedInPicture.includes(product.id)}
            // A browser must not bring back an earlier choice: the server's picture is the final state.
            autoComplete="off"
          />
          <span aria-hidden="true">
            <span data-when="off">{text.connect}</span>
            <span data-when="on">{text.connected}</span>
          </span>
        </label>
      ) : null}
    </>
  );
}

/**
 * The moving strip and the four lists of names, for the Integrations page and home. The server renders the
 * final state: three connections made. The scripts only move the strip and play the connections once. It
 * renders one logo sprite, so a page uses it once. `level` is the heading level of the groups. The page
 * that takes it imports `styles/{logos,catalog,demo-integrations}.css`.
 */
export function Integrations({ locale, level = 2 }: { locale: Locale; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  const text = copy[locale];
  const titles: Record<IntegrationGroup, string> = {
    calls: text.calls,
    cards: text.followups,
    automations: text.automations,
    also: text.also,
  };
  return (
    <div className="int-demo" data-demo="integrations" data-phase="done">
      <LogoSprite logos={logos} />
      <div className="int-strip-wrap">
        {/* Decoration: the same names are in the lists below, so it is not read out. */}
        <div className="int-strip" aria-hidden="true">
          <div className="int-strip-track">
            {[1, 2].map((half) => (
              <ul key={half}>
                {stripProducts.map((product) => (
                  <li key={product.id}>
                    <Logo slug={product.logo![0]} className={product.logo![1]} variant="mono" />
                    <div>{nameOf(product, locale)}</div>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <StripIsland locale={locale} pause={text.pause} resume={text.resume} />
      </div>
      <div className="wrap int-groups">
        {integrationGroups.map((group) => (
          <div key={group} className="int-group" data-group={group}>
            <div className="int-group-head">
              <div className="int-group-title">
                <Heading id={`int-${group}`}>{titles[group]}</Heading>
                <span id={`int-${group}-soon`}>
                  <Soon locale={locale} claims={groupClaims(group)} />
                </span>
              </div>
              {group === 'cards' ? (
                <ConnectIsland locale={locale} skip={text.skip} replay={text.replay} />
              ) : null}
            </div>
            <ul aria-labelledby={`int-${group}`}>
              {integrationProducts
                .filter((product) => product.group === group)
                .map((product) => (
                  <li
                    key={product.id}
                    // Nothing on the first screen may wait half transparent, so only the lower lists do.
                    className={
                      group === 'automations' || group === 'also' ? 'int-card rv-s' : 'int-card'
                    }
                    data-product={product.id}
                  >
                    <Card product={product} locale={locale} />
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
