import type { Messages } from '@/content/messages';
import { megabytes, type ReleaseInfo } from '@/lib/release';

export function Install({
  messages,
  release,
  notarized,
}: {
  messages: Messages;
  release: ReleaseInfo;
  notarized: boolean;
}) {
  const { install, hero } = messages;
  return (
    <section
      className="inst below"
      id="install"
      data-screen="land-install"
      aria-labelledby="h-inst"
    >
      <div className="wrap">
        <p className="lbl">{install.eyebrow}</p>
        <h2 id="h-inst" className="h-lg">
          {install.title}
        </h2>
        <a className="dlbar" href={release.dmgUrl} rel="noopener">
          <span>
            {install.download}
            {release.prerelease ? ` · ${install.beta}` : null}
          </span>
          <span className="arr" aria-hidden="true">
            →
          </span>
        </a>
        <p className="meta install-meta">
          <a href={release.notesUrl} rel="noopener">
            {release.version}
          </a>
          {release.prerelease ? ` · ${install.beta}` : null}
          {' · '}
          {hero.requirements} · {megabytes(release.dmgSizeBytes)} MB ·{' '}
          <a href={`https://github.com/${release.repo}/releases`} rel="noopener">
            {install.allReleases}
          </a>
        </p>
        <ol className="steps">
          {install.steps.map((step) => (
            <li key={step.title}>
              <b>{step.title}</b>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        {notarized ? null : (
          <p className="note">
            <b>{install.gatekeeperLead}</b> {install.gatekeeperText}
          </p>
        )}
        {release.sha256 ? (
          <p className="sha">
            {install.checksum}: {release.sha256}
          </p>
        ) : null}
      </div>
    </section>
  );
}
