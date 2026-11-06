import Link from 'next/link';

export default function RootPage() {
  return (
    <main className="wrap">
      <p className="lead">
        <Link href="/en/" prefetch={false}>
          English
        </Link>{' '}
        ·{' '}
        <Link href="/pl/" lang="pl" prefetch={false}>
          Polski
        </Link>
      </p>
    </main>
  );
}
