import { catalogBadge, catalogClaim, type CatalogProduct } from '@/content/catalog';
import { catalogBadges as en } from '@/content/en';
import { catalogBadges as pl } from '@/content/pl';
import type { Locale } from '@/lib/i18n';

const labels = { en, pl };

/** Use this server component wherever a catalogue name is presented with its availability. */
export function CatalogName({ product, locale }: { product: CatalogProduct; locale: Locale }) {
  const route = catalogBadge(product, catalogClaim(product).status);
  return (
    <span>
      {locale === 'pl' ? (product.polishName ?? product.name) : product.name}
      <span className="catalog-badge" data-route={route}>
        {labels[locale][route]}
      </span>
    </span>
  );
}
