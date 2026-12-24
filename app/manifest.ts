import type { MetadataRoute } from 'next';
import { isV7 } from '@/lib/design';
import { V7_ICONS } from '@/lib/design-assets';
import { pathFor } from '@/lib/seo';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lintel',
    short_name: 'Lintel',
    description: 'Meeting notes. Local first.',
    start_url: pathFor('en', 'home'),
    display: 'browser',
    background_color: '#161310',
    theme_color: '#161310',
    // In v7 the large sizes get the full drawing of Hum, never the simplified tab icon (`HUM.md`).
    icons: [
      { src: isV7 ? V7_ICONS.full : '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: isV7 ? V7_ICONS.png192 : '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: isV7 ? V7_ICONS.png512 : '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
