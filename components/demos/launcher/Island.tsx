'use client';

import type { ReactNode } from 'react';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';
import type { LauncherCopy } from './LauncherView';

const load = () => import('./LauncherDemo');

/** Loads the moving demo when it is about to come into view. Until then `children` is its final state. */
export function LauncherIsland({
  locale,
  copy,
  children,
}: {
  locale: Locale;
  copy: LauncherCopy;
  children: ReactNode;
}) {
  return (
    <LazyIsland name="launcher" locale={locale} trigger="view" load={load} props={{ copy }}>
      {children}
    </LazyIsland>
  );
}
