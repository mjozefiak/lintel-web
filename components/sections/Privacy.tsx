import type { Messages } from '@/content/messages';

export function Privacy({ messages, repoUrl }: { messages: Messages; repoUrl: string }) {
  const { privacy } = messages;
  return (
    <section
      className="priv below"
      id="privacy"
      data-screen="land-privacy"
      aria-labelledby="h-priv"
    >
      <div className="wrap">
        <p className="lbl">{privacy.eyebrow}</p>
        <h2 id="h-priv">{privacy.title}</h2>
        <div className="cols">
          {privacy.items.map((item) => (
            <div className="col" key={item.label}>
              <p className="lbl">{item.label}</p>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
        <p className="meta priv-meta">
          <a href={repoUrl} rel="noopener">
            {privacy.source}
          </a>{' '}
          · <span>{privacy.telemetry}</span>
        </p>
      </div>
    </section>
  );
}
