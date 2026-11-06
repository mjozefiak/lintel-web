import type { Metadata } from 'next';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Lintel',
  robots: { index: false, follow: true },
};

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="refresh" content="0;url=/en/" />
      </head>
      <body>{children}</body>
    </html>
  );
}
