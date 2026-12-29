import { CatalogItem } from '@/components/ui/CatalogItem';
import { GlobeIcon, LockIcon, ProcessorIcon, UpDownIcon } from '@/components/ui/icons';
import { LogoSprite } from '@/components/ui/Logo';
import { Soon } from '@/components/ui/Soon';
import {
  catalog,
  catalogClaim,
  catalogRoute,
  catalogName,
  type CatalogProduct,
} from '@/content/catalog';
import { models as en } from '@/content/en/models';
import { models as pl } from '@/content/pl/models';
import { shellText } from '@/content/nav';
import type { Locale } from '@/lib/i18n';
import { pendingClaims, pendingKey } from '@/lib/soon';
import { ModelsIsland } from './Island';

const copy = { en: en.demo, pl: pl.demo };

/** The groups of the picker, in the order of the catalogue. */
export const modelGroups = ['mac', 'acc', 'own'] as const;

/** Every name of the Models page, in the order of the catalogue. */
export const modelProducts = catalog.filter((product) =>
  (modelGroups as readonly string[]).includes(product.group),
);

const BUILT_IN = 'writer-llama-cpp';

/** The names of one group on home: one row of the picker, which has the models that the story chooses. */
const HOME_ROW = 2;
export const homeModelProducts = modelGroups.flatMap((group) =>
  modelProducts.filter((product) => product.group === group).slice(0, HOME_ROW),
);

/**
 * What the settings picture shows after a model is chosen, or `null` for a name that is only planned. A
 * model that no release has yet can be chosen too: the picture then carries the sign (`PickSoon`).
 * A provider reached "via endpoint" is set up as an endpoint in the app, so the picture says so.
 */
export function pickOf(product: CatalogProduct): string | null {
  const route = catalogRoute(product, catalogClaim(product).status);
  if (route === 'coming') return null;
  return route === 'endpoint' || product.group === 'own' ? 'endpoint' : product.id;
}

/** The sign of a group of the picker: its title or its note says something that no release does yet. */
export function GroupSoon({
  locale,
  group,
}: {
  locale: Locale;
  group: (typeof modelGroups)[number];
}) {
  const claims = pendingKey(
    `pages.models.demo.groups.${group}.title`,
    `pages.models.demo.groups.${group}.note`,
  );
  // The account group has Claude, so there the sign names the part that is missing.
  const about = claims.includes('writer-api-key') ? shellText.soonApiKeys[locale] : undefined;
  return <Soon locale={locale} claims={claims} about={about} />;
}

/** The claims without a release behind a choice: the model itself, and the way it is reached. */
function pendingPick(product: CatalogProduct): string[] {
  const way = { mac: [], acc: [`to.${product.id}`], own: ['own'] }[
    product.group as (typeof modelGroups)[number]
  ];
  return [
    ...pendingClaims([product.id]),
    ...pendingKey(...way.map((key) => `pages.models.demo.where.${key}`)),
  ];
}

/** The sign under a sentence of the settings picture, about the choice that the sentence is of. */
function PickSoon({ locale, product }: { locale: Locale; product: CatalogProduct }) {
  return <Soon locale={locale} claims={pendingPick(product)} />;
}

function ModelCard({
  product,
  locale,
  about,
}: {
  product: CatalogProduct;
  locale: Locale;
  about?: string;
}) {
  const pick = pickOf(product);
  const body = (
    <>
      {product.logo ? null : (
        <span className="model-glyph">
          {product.group === 'own' ? <GlobeIcon /> : <ProcessorIcon />}
        </span>
      )}
      <CatalogItem product={product} locale={locale} />
      {about ? <span className="model-about">{about}</span> : null}
    </>
  );
  if (!pick) return <div className="model-card">{body}</div>;
  return (
    <label className="model-card">
      <input
        type="radio"
        name="notes-model"
        value={product.id}
        data-pick={pick}
        data-planned={pendingClaims([product.id]).length ? '' : undefined}
        defaultChecked={product.id === BUILT_IN}
        // A browser must not bring back an earlier choice: the server's picture is the built-in model.
        autoComplete="off"
      />
      {body}
    </label>
  );
}

/**
 * The model picker and the settings picture, for the Models page and home. The radios drive the picture
 * through CSS alone (`styles/demo-models.css`), so choosing works without a script; the script only plays a
 * short story once. It renders one logo sprite, so a page uses it once. `compact` is the picker of home:
 * one row of each group, without the sentence about the names that only the page has.
 */
export function Models({ locale, compact }: { locale: Locale; compact?: boolean }) {
  const shown = compact ? homeModelProducts : modelProducts;
  const text = copy[locale];
  const about: Readonly<Record<string, string>> = text.about;
  const sentTo: Readonly<Record<string, string>> = text.where.to;
  const names = shown.filter((product) => pickOf(product) === product.id);
  const own = shown.find(({ group }) => group === 'own')!;
  return (
    <div className="models-demo" data-demo="models" data-phase="done">
      <LogoSprite logos={shown.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : []))} />
      <fieldset className="models-list">
        <legend>{text.legend}</legend>
        {modelGroups.map((group) => (
          <div key={group} className="models-group" data-group={group}>
            <div className="models-group-head">
              <h3 id={`models-${group}`}>{text.groups[group].title}</h3>
              <GroupSoon locale={locale} group={group} />
              <p>{text.groups[group].note}</p>
            </div>
            {group === 'acc' && !compact ? <p className="models-keys">{text.keys}</p> : null}
            <ul aria-labelledby={`models-${group}`}>
              {shown
                .filter((product) => product.group === group)
                .map((product) => (
                  <li key={product.id} data-product={product.id}>
                    <ModelCard product={product} locale={locale} about={about[product.id]} />
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </fieldset>
      <div className="models-settings">
        <div className="models-win">
          <div className="models-bar">
            <span className="models-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <p>{text.window}</p>
          </div>
          <div className="models-rows">
            <div className="models-row" data-row="notes">
              <p>{text.notesLabel}</p>
              <div className="models-popup">
                {/* One block each, so that no two names run together as one word of text. */}
                <div className="models-swap">
                  {names.map((product) => (
                    <div key={product.id} data-shows={product.id}>
                      {product.id === BUILT_IN ? text.builtin : catalogName(product, locale)}
                    </div>
                  ))}
                  <div data-shows="endpoint">{text.endpoint}</div>
                </div>
                <UpDownIcon />
              </div>
            </div>
            <div className="models-row" data-row="tidy">
              <div>
                <p>{text.tidyLabel}</p>
                <p className="models-help">{text.tidyHelp}</p>
              </div>
              <div className="models-popup">
                <span>{text.tidyBuiltin}</span>
                <UpDownIcon />
              </div>
            </div>
            <div className="models-where" aria-live="polite">
              <LockIcon />
              <div className="models-swap">
                {names.map((product) => (
                  <div key={product.id} data-shows={product.id}>
                    {product.group === 'mac' ? text.where.local : sentTo[product.id]}{' '}
                    <PickSoon locale={locale} product={product} />
                  </div>
                ))}
                <div data-shows="endpoint">
                  {text.where.own} <PickSoon locale={locale} product={own} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <ModelsIsland locale={locale} skip={text.skip} replay={text.replay} />
      </div>
    </div>
  );
}
