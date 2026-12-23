'use client';

import type { ReactNode } from 'react';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';
import type { NotesCopy } from './NotesView';

const load = () => import('./NotesDemo');

/** Loads the moving demo when it is about to come into view. Until then `children` is its final state. */
export function NotesIsland({
  locale,
  copy,
  children,
}: {
  locale: Locale;
  copy: NotesCopy;
  children: ReactNode;
}) {
  return (
    <LazyIsland name="meeting-notes" locale={locale} trigger="view" load={load} props={{ copy }}>
      {children}
    </LazyIsland>
  );
}
