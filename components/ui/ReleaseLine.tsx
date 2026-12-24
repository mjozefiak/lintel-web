import { Fragment } from 'react';

/**
 * The facts under a download button: the version and the details. No Beta label (owner decision
 * 2026-12-19). A line ends only between two facts, after the dot. Without a checksum its line is left out.
 */
export function ReleaseLine({
  version,
  details,
  sha256,
}: {
  version: string;
  details: readonly string[];
  sha256: string | null;
}) {
  // A detail may hold two facts of its own, such as "Apple silicon · Free".
  const facts = [version, ...details].join(' · ').split(' · ');
  return (
    <div className="release">
      <p>
        {facts.map((fact, i) => (
          <Fragment key={fact}>
            {i ? ' ' : null}
            <span className="fact">{i < facts.length - 1 ? `${fact} ·` : fact}</span>
          </Fragment>
        ))}
      </p>
      {sha256 ? (
        <p>
          <span className="sha">SHA-256 {sha256}</span>
        </p>
      ) : null}
    </div>
  );
}
