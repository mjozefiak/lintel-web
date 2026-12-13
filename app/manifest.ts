import type { MetadataRoute } from 'next';
import { pathFor } from '@/lib/seo';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lintel',
    short_name: 'Lintel',
    description: 'Meeting notes that stay on your Mac.',
    start_url: pathFor('en', 'home'),
    display: 'browser',
    background_color: '#161310',
    theme_color: '#161310',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
