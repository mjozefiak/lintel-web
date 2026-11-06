import type { ReactNode } from 'react';

export type DemoSize = 'hero' | 'record' | 'dictate' | 'launcher' | 'tile';

/**
 * A box whose size is fixed in CSS (`--demo-*-h`, see globals.css). Phase 2 mounts the real,
 * interactive demo inside it; the box never changes size, so the layout cannot shift.
 */
export function DemoBox({
  size,
  label,
  children,
}: {
  size: DemoSize;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className={`demo demo-${size}`} role="group" aria-label={label} data-demo={size}>
      {children}
    </div>
  );
}
