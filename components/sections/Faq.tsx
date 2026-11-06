import type { Messages } from '@/content/messages';

export function Faq({ messages }: { messages: Messages }) {
  const { faq } = messages;
  return (
    <section className="faq below" id="faq" data-screen="land-faq" aria-labelledby="h-faq">
      <div className="wrap">
        <p className="lbl">{faq.eyebrow}</p>
        <h2 id="h-faq" className="h-lg">
          {faq.title}
        </h2>
        <div className="list">
          {faq.items.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
