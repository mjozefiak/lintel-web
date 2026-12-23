'use client';

import type { ReactNode } from 'react';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';
import type { HeroCopy, HeroMetas } from './HeroView';

const load = () => import('./HeroDemo');

/** Loads the moving demo when it is about to come into view. Until then `children` is its final state. */
export function HeroIsland({
  locale,
  copy,
  metas,
  id,
  children,
}: {
  locale: Locale;
  copy: HeroCopy;
  metas: HeroMetas;
  id: string;
  children: ReactNode;
}) {
  return (
    <LazyIsland
      name="hero-story"
      locale={locale}
      trigger="view"
      load={load}
      props={{ copy, metas, id }}
    >
      {children}
    </LazyIsland>
  );
}
