/**
 * The facts under a download button. `beta` is the label of a pre-release and `null` for a stable one
 * (required, R10). Without a checksum its line is left out.
 */
export function ReleaseLine({
  version,
  beta,
  details,
  sha256,
}: {
  version: string;
  beta: string | null;
  details: readonly string[];
  sha256: string | null;
}) {
  return (
    <div className="release">
      <p>{[beta ? `${version} ${beta}` : version, ...details].join(' · ')}</p>
      {sha256 ? (
        <p>
          <span className="sha">SHA-256 {sha256}</span>
        </p>
      ) : null}
    </div>
  );
}
