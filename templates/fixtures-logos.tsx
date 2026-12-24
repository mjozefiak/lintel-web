import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/logos.css';
import '@/styles/catalog.css';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { CatalogItem } from '@/components/ui/CatalogItem';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { catalog } from '@/content/catalog';
import { getMessages, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

const titles = { en: 'Catalogue logos', pl: 'Logotypy katalogu' };
const logos = catalog.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : []));
const monoSample = { slug: 'slack', variant: 'mono' } as const;

// Postbuild moves this route to .next/fixtures/. The static server exposes it with E2E_FIXTURES=1.
export function logosRoute(locale: Locale) {
  // The tab title is the brand, which has a copy key: the discovery test (`tests/unit/discovery.test.ts`)
  // walks every route module and binds each metadata string to a key, deployed or not.
  const metadata: Metadata = {
    title: getMessages(locale).nav.brand,
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <LogosPage locale={locale} /> };
}

function LogosPage({ locale }: { locale: Locale }) {
  return (
    <>
      <Header locale={locale} page="home" download={{ href: pathFor(locale, 'home') }} />
      <main id="main" className="band">
        <div className="wrap stack">
          <h1>{titles[locale]}</h1>
          <LogoSprite logos={[...logos, monoSample]} />
          <ul className="stack">
            {catalog.map((product) => (
              <li key={product.id}>
                <CatalogItem product={product} locale={locale} how />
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
