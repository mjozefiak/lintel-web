import { DemoBox } from '@/components/DemoBox';
import { LauncherView } from '@/components/demos/LauncherView';
import { ClipboardTileView, FilesTileView } from '@/components/demos/TileViews';
import { LazyIsland } from '@/components/islands/LazyIsland';
import { Stat } from '@/components/sections/Stats';
import { clipboardSample, filesSample } from '@/content/demos';
import type { Messages } from '@/content/messages';
import type { Locale } from '@/lib/i18n';
import { clipContent, emptyContent, filesTileContent } from '@/lib/launcher';

export function Around({ messages, locale }: { messages: Messages; locale: Locale }) {
  const { around } = messages;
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
          <DemoBox size="launcher" label={around.launcherLabel} live>
            <LazyIsland name="launcher" locale={locale} trigger="view">
              <LauncherView
                locale={locale}
                state={{
                  mode: 'search',
                  query: '',
                  selected: 0,
                  filter: 'all',
                  content: emptyContent(locale),
                  note: null,
                }}
              />
            </LazyIsland>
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
            <DemoBox size="tile" label={around.files.label} live>
              <LazyIsland name="files" locale={locale} trigger="view">
                <FilesTileView
                  locale={locale}
                  mode="files"
                  typed={filesSample.files}
                  content={filesTileContent(filesSample.files, 'files', locale)}
                  caret={false}
                />
              </LazyIsland>
            </DemoBox>
            <p className="note-sim">{around.files.note}</p>
          </div>
          <div className="tile" data-screen="land-around-clipboard">
            <p className="lbl">{around.clipboard.label}</p>
            <DemoBox size="tile" label={around.clipboard.label} live>
              <LazyIsland name="clipboard" locale={locale} trigger="view">
                <ClipboardTileView
                  locale={locale}
                  filter="all"
                  selected={clipboardSample.selected}
                  content={clipContent('all', '', new Set(), locale)}
                  note={null}
                />
              </LazyIsland>
            </DemoBox>
            <p className="note-sim">{around.clipboard.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
