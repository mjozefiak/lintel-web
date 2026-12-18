import type { ReactNode } from 'react';

/**
 * The heading of a page (`level` 1) or of a section: a label, the title and the first paragraph. Put `id`
 * in the section's `aria-labelledby`.
 */
export function SectionHead({
  id,
  eyebrow,
  title,
  lead,
  level = 2,
}: {
  id: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="section-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Heading id={id}>{title}</Heading>
      {lead ? <p className="lead">{lead}</p> : null}
    </div>
  );
}
