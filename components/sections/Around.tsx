import { DemoBox } from '@/components/DemoBox';
import { Stat } from '@/components/sections/Stats';
import type { Messages } from '@/content/messages';

export function Around({ messages }: { messages: Messages }) {
  const { around, demo } = messages;
  return (
    <section
      className="band around"
      id="around"
      data-screen="land-around"
      aria-labelledby="h-around"
    >
      <div className="wrap">
        <p className="lbl">{around.eyebrow}</p>
        <h2 id="h-around" className="h-xl">
          {around.title}
        </h2>
        <p className="lead around-lead">{around.text}</p>
        <div className="stage">
          <DemoBox size="launcher" label={around.launcherLabel}>
            <span className="demo-caption">{demo.placeholder}</span>
          </DemoBox>
        </div>
        <div className="stats mini-stats">
          {around.performance.map((p) => (
            <Stat key={p.fact} {...p} />
          ))}
        </div>
        <div className="two">
          <div className="tile" data-screen="land-around-files">
            <p className="lbl">{around.files.label}</p>
            <DemoBox size="tile" label={around.files.label}>
              <span className="demo-caption">{demo.placeholder}</span>
            </DemoBox>
            <p className="note-sim">{around.files.note}</p>
          </div>
          <div className="tile" data-screen="land-around-clipboard">
            <p className="lbl">{around.clipboard.label}</p>
            <DemoBox size="tile" label={around.clipboard.label}>
              <span className="demo-caption">{demo.placeholder}</span>
            </DemoBox>
            <p className="note-sim">{around.clipboard.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
