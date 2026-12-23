import { catalogBadge, catalogClaim, catalogRoute, type CatalogProduct } from '@/content/catalog';
import { catalogBadges as en } from '@/content/en';
import { catalogBadges as pl } from '@/content/pl';
import type { Locale } from '@/lib/i18n';

const labels = { en, pl };

/**
 * Use this server component wherever a catalogue name is presented with its availability. `how` is for a
 * list under a "Coming soon" sign: the badge then names the route alone.
 */
export function CatalogName({
  product,
  locale,
  how,
}: {
  product: CatalogProduct;
  locale: Locale;
  how?: boolean;
}) {
  const route = (how ? catalogRoute : catalogBadge)(product, catalogClaim(product).status);
  return (
    <span>
      {locale === 'pl' ? (product.polishName ?? product.name) : product.name}
      <span className="catalog-badge" data-route={route}>
        {labels[locale][route]}
      </span>
    </span>
  );
}
