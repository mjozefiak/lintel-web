import type { ReactNode } from 'react';

/** A short fact with an optional icon, not a control. */
export function Chip({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="chip">
      {icon}
      {children}
    </span>
  );
}

/** Marks a pre-release. */
export function BetaChip({ label }: { label: string }) {
  return <span className="chip-beta">{label}</span>;
}
