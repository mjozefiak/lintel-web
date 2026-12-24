import type { ReactNode } from 'react';
import { keepShortWords } from '@/lib/typography';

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
  sign,
}: {
  id: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  level?: 1 | 2;
  /** Stands right above the title: the "Coming soon" sign of a page whose feature no release has. */
  sign?: ReactNode;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="section-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      {sign}
      <Heading id={id}>{typeof title === 'string' ? keepShortWords(title) : title}</Heading>
      {lead ? <p className="lead">{lead}</p> : null}
    </div>
  );
}
