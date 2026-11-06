import { notFound } from 'next/navigation';
import { Hero } from '@/components/Hero';
import { Nav } from '@/components/Nav';
import { getMessages, isLocale } from '@/lib/i18n';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getMessages(locale);
  return (
    <>
      <a className="skip" href="#main">
        {messages.nav.skip}
      </a>
      <Nav locale={locale} messages={messages} />
      <main id="main">
        <Hero messages={messages} />
      </main>
    </>
  );
}
