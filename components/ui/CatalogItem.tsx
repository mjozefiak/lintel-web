import { catalogBadge, catalogClaim, type CatalogProduct } from '@/content/catalog';
import { catalogBadges as en } from '@/content/en';
import { catalogBadges as pl } from '@/content/pl';
import type { Locale } from '@/lib/i18n';
import { Logo } from './Logo';

const labels = { en, pl };

/** A v7 catalogue name and its route. Import styles/catalog.css and styles/logos.css on the page. */
export function CatalogItem({
  product,
  locale,
  variant,
}: {
  product: CatalogProduct;
  locale: Locale;
  variant?: 'brand' | 'mono';
}) {
  const route = catalogBadge(product, catalogClaim(product).status);
  const name = locale === 'pl' ? (product.polishName ?? product.name) : product.name;
  return (
    <span className="catalog-item">
      {product.logo && (
        <Logo slug={product.logo[0]} className={product.logo[1]} variant={variant} />
      )}
      <span>{name}</span>
      <span className="catalog-badge" data-route={route}>
        {labels[locale][route]}
      </span>
    </span>
  );
}
