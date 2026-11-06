import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function pngSize(path: string) {
  const bytes = readFileSync(new URL(`../../${path}`, import.meta.url));
  expect(bytes.subarray(1, 4).toString('ascii'), path).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('committed raster assets', () => {
  it('has a 1200x630 Open Graph image per locale', () => {
    for (const locale of ['en', 'pl'])
      expect(pngSize(`public/og/${locale}.png`)).toEqual({ width: 1200, height: 630 });
  });

  it('has the app icons at their sizes', () => {
    expect(pngSize('public/icons/icon-192.png')).toEqual({ width: 192, height: 192 });
    expect(pngSize('public/icons/icon-512.png')).toEqual({ width: 512, height: 512 });
    expect(pngSize('app/apple-icon.png')).toEqual({ width: 180, height: 180 });
  });
});
