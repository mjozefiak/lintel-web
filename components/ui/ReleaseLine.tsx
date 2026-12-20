/**
 * The facts under a download button: the version and the details. No Beta label (owner decision
 * 2026-12-19). Without a checksum its line is left out.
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
  return (
    <div className="release">
      <p>{[version, ...details].join(' · ')}</p>
      {sha256 ? (
        <p>
          <span className="sha">SHA-256 {sha256}</span>
        </p>
      ) : null}
    </div>
  );
}
