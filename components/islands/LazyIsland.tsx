'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import type { Locale } from '@/lib/i18n';

export type IslandName = 'notes' | 'record' | 'dictate' | 'launcher' | 'files' | 'clipboard';
type Loader<P> = () => Promise<{ default: ComponentType<P> }>;
type Own = { locale: Locale };

// One lazy chunk per demo. Nothing here is imported by the page at load time.
const loaders: Record<IslandName, Loader<Own>> = {
  notes: () => import('@/components/demos/NotesDemo'),
  record: () => import('@/components/demos/RecordDemo'),
  dictate: () => import('@/components/demos/DictateDemo'),
  launcher: () => import('@/components/demos/LauncherDemo'),
  files: () => import('@/components/demos/FilesTileDemo'),
  clipboard: () => import('@/components/demos/ClipboardTileDemo'),
};

/**
 * Renders the server-rendered final state (`children`) and swaps in the interactive demo once its
 * chunk has loaded. `idle` loads after the page settled (or on the first touch), `view` loads when
 * the box is about to scroll into view. The box has a fixed size in CSS, so the swap cannot move
 * anything; if the chunk fails to load the static state simply stays. A control of the static state that
 * has the focus hands it to the one with the same `id` in the demo.
 *
 * A new demo passes its own `load`, and the `props` its component needs besides `locale`, from a client
 * wrapper (`components/demos/<name>/Island.tsx`); it does not touch this file. Without `load` the `name`
 * picks one of the old demos above.
 */
export function LazyIsland<P extends object = object>({
  name,
  locale,
  trigger,
  children,
  load: ownLoader,
  props,
}: {
  locale: Locale;
  trigger: 'idle' | 'view';
  children: ReactNode;
} & (
  | { name: IslandName; load?: undefined; props?: undefined }
  | { name: string; load: Loader<Own & P>; props: P }
)) {
  const ref = useRef<HTMLDivElement>(null);
  const [Demo, setDemo] = useState<ComponentType<Own & P> | null>(null);
  // Read when the chunk is wanted, so a loader that is a new function on each render starts nothing again.
  const loader = useRef<Loader<Own & P>>(undefined);
  const focused = useRef('');
  useEffect(() => {
    loader.current = ownLoader ?? (loaders[name as IslandName] as Loader<Own & P>);
  });

  useEffect(() => {
    const node = ref.current;
    let cancelled = false;
    let started = false;
    const cleanups: Array<() => void> = [];
    const load = () => {
      if (started) return;
      started = true;
      loader
        .current?.()
        .then((module) => {
          if (cancelled) return;
          const active = document.activeElement;
          focused.current = active && node?.contains(active) ? active.id : '';
          setDemo(() => module.default);
        })
        .catch(() => {
          /* keep the static state */
        });
    };

    const onIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(load, { timeout: 4000 });
        cleanups.push(() => window.cancelIdleCallback(handle));
      } else {
        const handle = window.setTimeout(load, 1500);
        cleanups.push(() => window.clearTimeout(handle));
      }
    };

    if (trigger === 'idle') {
      if (document.readyState === 'complete') onIdle();
      else {
        window.addEventListener('load', onIdle, { once: true });
        cleanups.push(() => window.removeEventListener('load', onIdle));
      }
      // a first touch before the chunk arrived should not be wasted
      for (const type of ['pointerdown', 'focusin', 'keydown'] as const) {
        node?.addEventListener(type, load, { once: true, passive: true });
        cleanups.push(() => node?.removeEventListener(type, load));
      }
    } else if (node && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            load();
          }
        },
        { rootMargin: '300px 0px' },
      );
      observer.observe(node);
      cleanups.push(() => observer.disconnect());
    } else {
      onIdle();
    }
    return () => {
      cancelled = true;
      for (const fn of cleanups) fn();
    };
  }, [name, trigger]);

  // The swap removes the element that has the focus; without this the keyboard starts again at the top.
  useLayoutEffect(() => {
    if (Demo && focused.current)
      document.getElementById(focused.current)?.focus({ preventScroll: true });
    focused.current = '';
  }, [Demo]);

  return (
    <div ref={ref} className="island" data-island={name} data-ready={Demo ? 'true' : 'false'}>
      {Demo ? <Demo locale={locale} {...(props as P)} /> : children}
    </div>
  );
}
