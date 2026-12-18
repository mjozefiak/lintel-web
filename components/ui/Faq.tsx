import type { ReactNode } from 'react';
import { DownIcon } from './icons';

export type Question = { question: string; answer: ReactNode };

/** Questions in grouped rows. Native `<details>`, so they open without JavaScript. */
export function Faq({ items }: { items: readonly Question[] }) {
  return (
    <div className="rows faq">
      {items.map(({ question, answer }) => (
        <details key={question}>
          <summary className="row">
            {question}
            <DownIcon />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
