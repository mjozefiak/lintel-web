'use client';

import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';

const load = () => import('./PillFollow');

/** Loads the script of the pill when the pill is about to come into view. It draws nothing itself. */
export function PillIsland({ locale }: { locale: Locale }) {
  return (
    <LazyIsland name="how-pill" locale={locale} trigger="view" load={load} props={{}}>
      {null}
    </LazyIsland>
  );
}
