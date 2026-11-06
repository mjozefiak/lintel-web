import type { Messages } from '@/content/messages';

/** Words are separate spans so CSS can light them up one by one while scrolling (no JavaScript). */
export function Manifesto({ messages }: { messages: Messages }) {
  const words = messages.manifesto.split(/\s+/);
  return (
    <section className="band" data-screen="land-manifesto">
      <div className="wrap">
        <p className="mf">
          {words.map((word, index) => (
            <span key={index}>{word} </span>
          ))}
        </p>
      </div>
    </section>
  );
}
