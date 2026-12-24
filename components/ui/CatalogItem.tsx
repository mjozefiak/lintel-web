import { CatalogName } from '@/components/CatalogName';
import type { CatalogProduct } from '@/content/catalog';
import type { Locale } from '@/lib/i18n';
import { Logo } from './Logo';

/** A v7 catalogue mark, name and route. Import styles/catalog.css and styles/logos.css on the page. */
export function CatalogItem({
  product,
  locale,
  variant,
  how,
}: {
  product: CatalogProduct;
  locale: Locale;
  variant?: 'brand' | 'mono';
  /** See `CatalogName`. */
  how?: boolean;
}) {
  return (
    <span className="catalog-item">
      {product.logo && (
        <Logo slug={product.logo[0]} className={product.logo[1]} variant={variant} />
      )}
      <CatalogName product={product} locale={locale} how={how} />
    </span>
  );
}
