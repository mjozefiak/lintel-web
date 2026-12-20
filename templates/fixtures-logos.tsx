import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { CatalogItem } from '@/components/ui/CatalogItem';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { catalog } from '@/content/catalog';
import type { Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';
import { logosStylesheet } from '@/templates/fixtures-logos-css';

const titles = { en: 'Catalogue logos', pl: 'Logotypy katalogu' };
const logos = catalog.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : []));
const monoSample = { slug: 'slack', variant: 'mono' } as const;

// Postbuild moves this route to .next/fixtures/. The static server exposes it with E2E_FIXTURES=1.
export function logosRoute(locale: Locale) {
  const metadata: Metadata = {
    title: titles[locale],
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <LogosPage locale={locale} /> };
}

function LogosPage({ locale }: { locale: Locale }) {
  return (
    <>
      <link rel="stylesheet" href={logosStylesheet(locale)} precedence="default" />
      <Header locale={locale} page="home" download={{ href: pathFor(locale, 'home') }} />
      <main id="main" className="band">
        <div className="wrap stack">
          <h1>{titles[locale]}</h1>
          <LogoSprite logos={[...logos, monoSample]} />
          <ul className="stack">
            {catalog.map((product) => (
              <li key={product.id}>
                <CatalogItem product={product} locale={locale} />
              </li>
            ))}
          </ul>
          <Logo {...monoSample} title="Slack" />
        </div>
      </main>
      <Footer locale={locale} page="home" />
    </>
  );
}
