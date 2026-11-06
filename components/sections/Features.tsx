import type { ReactNode } from 'react';
import { DemoBox } from '@/components/DemoBox';
import { DICTATE_DONE, DictateView } from '@/components/demos/DictateView';
import { RECORD_DONE, RecordView } from '@/components/demos/RecordView';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Locale } from '@/lib/i18n';
import type { FeatureCopy, Messages } from '@/content/messages';

function Feature({
  id,
  screen,
  copy,
  children,
}: {
  id: string;
  screen: string;
  copy: FeatureCopy;
  children: ReactNode;
}) {
  return (
    <section className="feat below" data-screen={screen} aria-labelledby={id}>
      <div className="hd">
        <p className="no">{copy.number}</p>
        <h2 id={id}>{copy.title}</h2>
        <p className="tx">{copy.text}</p>
        <ul>
          {copy.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </div>
      {children}
    </section>
  );
}

export function Features({ messages, locale }: { messages: Messages; locale: Locale }) {
  const { record, correct, dictate } = messages.features;
  return (
    <div className="wrap" id="features">
      <Feature id="h-rec" screen="land-record" copy={record}>
        <div className="rec-wrap">
          <DemoBox size="record" label={record.demoLabel} live>
            <LazyIsland name="record" locale={locale} trigger="view">
              <RecordView locale={locale} state={RECORD_DONE} />
            </LazyIsland>
          </DemoBox>
          <p className="note-sim">{record.note}</p>
        </div>
      </Feature>

      <Feature id="h-trust" screen="land-trust" copy={correct}>
        <div className="card">
          <div className="cmp-h">
            <span className="mono">{correct.compare}</span>
            <span className="pill">{correct.pillBefore}</span>
            <span aria-hidden="true">→</span>
            <span className="pill you">{correct.pillAfter}</span>
          </div>
          <div className="diff">
            <div className="dfl ctx">{correct.heading}</div>
            <div className="dfl del">
              <b>−</b>
              <span>{correct.removed}</span>
              <em>{correct.ai}</em>
            </div>
            <div className="dfl add">
              <b>+</b>
              <span>{correct.added}</span>
              <em>{correct.you}</em>
            </div>
          </div>
          <p className="note-sim">{correct.hint}</p>
        </div>
      </Feature>

      <Feature id="h-dict" screen="land-dictate" copy={dictate}>
        <div className="card demo-dictate-card">
          <DemoBox size="dictate" label={dictate.doc} live>
            <LazyIsland name="dictate" locale={locale} trigger="view">
              <DictateView locale={locale} state={DICTATE_DONE} />
            </LazyIsland>
          </DemoBox>
          <p className="note-sim">{dictate.note}</p>
        </div>
      </Feature>
    </div>
  );
}
