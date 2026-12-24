import { CatalogItem } from '@/components/ui/CatalogItem';
import { WebhookIcon } from '@/components/ui/icons';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { Soon } from '@/components/ui/Soon';
import {
  catalog,
  catalogBadge,
  catalogClaim,
  catalogRoute,
  integrationGroups,
  catalogName,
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

/** A name that Lintel is to connect to. A call app records; a coming name has nothing to connect. */
const connects = (product: CatalogProduct) =>
  (product.group === 'cards' || product.group === 'automations') && routeOf(product) !== 'coming';

/** A card with a control to connect it: only once a release has the product. */
export const canConnect = (product: CatalogProduct) => connects(product) && !product.notInRelease;

/**
 * A card under the "Coming soon" sign of its group says how the name will connect (`CatalogName how`).
 * "Native" would say that it is in Lintel, so a native name that no release has gets the `coming` badge.
 */
const saysHow = (product: CatalogProduct) => product.route !== 'native';

/** The badge that stands on the card of a name. */
export const cardRoute = (product: CatalogProduct) =>
  (saysHow(product) ? catalogRoute : catalogBadge)(product, catalogClaim(product).status);

/** The connections that the picture shows as made, once a release has them. The story makes them in turn. */
export const connectedInPicture: readonly string[] = [
  'actions-connector-gmail',
  'actions-connector-google-calendar',
  'actions-connector-calendar-mac',
];

/** The names that move in the strip: those to connect to that have a mark. The lists below hold them all. */
export const stripProducts = integrationProducts.filter(
  (product) => connects(product) && product.logo,
);

/**
 * How many names of a group home shows: one row of the lists on a wide screen, which has the connections
 * that the picture shows as made. The other apps are on the Integrations page only.
 */
const HOME_ROW: Record<IntegrationGroup, number> = {
  calls: 3,
  cards: 4,
  automations: 5,
  also: 0,
};
export const homeIntegrationProducts = integrationGroups.flatMap((group) =>
  integrationProducts.filter((product) => product.group === group).slice(0, HOME_ROW[group]),
);

const spriteOf = (products: readonly CatalogProduct[]) =>
  products.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : []));

/** The claims behind the sign of one group: those of its heading, of its descriptions and of its names. */
function groupClaims(group: IntegrationGroup, products: readonly CatalogProduct[]) {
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
      <CatalogItem product={product} locale={locale} how={saysHow(product)} />
      {about ? <p className="int-about">{about}</p> : null}
      {canConnect(product) ? (
        // A real checkbox, so it works without a script; the word on it follows its state.
        <label className="int-connect">
          <input
            type="checkbox"
            name="connect"
            value={product.id}
            aria-label={text.connectName.replace('{name}', catalogName(product, locale))}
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
 * The moving strip and the four lists of names, for the Integrations page; `compact` is home, with one row
 * of each list and no strip. The server renders the final state: of the three connections of the picture,
 * those that a release has are made. The scripts only move the strip and play those connections once; with
 * none there is no story and no button. It renders one logo sprite, so a page uses it once. `level` is the
 * heading level of the groups. `products` is for the tests, which show the lists as they will be after a
 * release. The page that takes it imports `styles/{logos,catalog,demo-integrations}.css`.
 */
export function Integrations({
  locale,
  level = 2,
  compact,
  products = compact ? homeIntegrationProducts : integrationProducts,
}: {
  locale: Locale;
  level?: 2 | 3;
  compact?: boolean;
  products?: readonly CatalogProduct[];
}) {
  const lists = integrationGroups
    .map((group) => [group, products.filter((product) => product.group === group)] as const)
    .filter(([, listed]) => listed.length);
  const logos = [
    ...spriteOf(products),
    ...(compact ? [] : stripProducts).map((product) => ({
      slug: product.logo![0],
      variant: 'mono' as const,
    })),
  ];
  const Heading = level === 2 ? 'h2' : 'h3';
  const text = copy[locale];
  const titles: Record<IntegrationGroup, string> = {
    calls: text.calls,
    cards: text.followups,
    automations: text.automations,
    also: text.also,
  };
  const story = products.some(
    (product) => connectedInPicture.includes(product.id) && canConnect(product),
  );
  return (
    <div className="int-demo" data-demo="integrations" data-phase="done" data-compact={compact}>
      <LogoSprite logos={logos} />
      {compact ? null : (
        <div className="int-strip-wrap">
          {/* Decoration: the same names are in the lists below, so it is not read out. */}
          <div className="int-strip" aria-hidden="true">
            <div className="int-strip-track">
              {[1, 2].map((half) => (
                <ul key={half}>
                  {stripProducts.map((product) => (
                    <li key={product.id}>
                      <Logo slug={product.logo![0]} className={product.logo![1]} variant="mono" />
                      <div>{catalogName(product, locale)}</div>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
          <StripIsland locale={locale} pause={text.pause} resume={text.resume} />
        </div>
      )}
      <div className="wrap int-groups">
        {lists.map(([group, listed]) => (
          <div key={group} className="int-group" data-group={group}>
            <div className="int-group-head">
              <div className="int-group-title">
                <Heading id={`int-${group}`}>{titles[group]}</Heading>
                <Soon locale={locale} claims={groupClaims(group, listed)} />
              </div>
              {group === 'cards' && story ? (
                <ConnectIsland locale={locale} skip={text.skip} replay={text.replay} />
              ) : null}
            </div>
            <ul aria-labelledby={`int-${group}`}>
              {listed.map((product) => (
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
