'use client';

import type { ReactNode } from 'react';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';
import type { DictationCopy } from './DictationView';

const load = () => import('./DictationDemo');

/** Loads the moving demo when it is about to come into view. Until then `children` is its final state. */
export function DictationIsland({
  locale,
  copy,
  children,
}: {
  locale: Locale;
  copy: DictationCopy;
  children: ReactNode;
}) {
  return (
    <LazyIsland name="dictation" locale={locale} trigger="view" load={load} props={{ copy }}>
      {children}
    </LazyIsland>
  );
}
