import Link from 'next/link';
import { pathFor } from '@/lib/seo';

export default function RootPage() {
  return (
    <main className="wrap">
      <p className="lead">
        <Link href={pathFor('en', 'home')} prefetch={false}>
          English
        </Link>{' '}
        ·{' '}
        <Link href={pathFor('pl', 'home')} lang="pl" prefetch={false}>
          Polski
        </Link>
      </p>
    </main>
  );
}
