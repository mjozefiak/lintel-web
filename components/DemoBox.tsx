import type { ReactNode } from 'react';

export type DemoSize = 'hero' | 'record' | 'dictate' | 'launcher' | 'tile';

/**
 * A box whose size is fixed in CSS (`--demo-*-h`, see globals.css). Phase 2 mounts the real,
 * interactive demo inside it; the box never changes size, so the layout cannot shift.
 */
export function DemoBox({
  size,
  label,
  live = false,
  children,
}: {
  size: DemoSize;
  label: string;
  /** The content is a real replica (not a placeholder): drop the dashed placeholder frame. */
  live?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`demo demo-${size}${live ? ' is-live' : ''}`}
      role="group"
      aria-label={label}
      data-demo={size}
    >
      {children}
    </div>
  );
}
