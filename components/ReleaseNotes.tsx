import type { Block, Inline } from '@/lib/changelog';

const inline = (parts: readonly Inline[]) =>
  parts.map((part, i) => {
    switch (part.type) {
      case 'bold':
        return <strong key={i}>{part.text}</strong>;
      case 'code':
        return <code key={i}>{part.text}</code>;
      case 'link':
        return (
          <a key={i} href={part.href} rel="noopener">
            {part.text}
          </a>
        );
      default:
        return part.text;
    }
  });

/**
 * The notes of one version as React text nodes, so nothing in them is ever read as HTML. The notes are a
 * record, not copy: the name and claim checks skip what stands in `.release-body`
 * (`tests/support/site-copy.ts`), which holds no `div` of its own.
 */
export function ReleaseNotes({ blocks, lang }: { blocks: readonly Block[]; lang?: string }) {
  return (
    <div className="release-body" lang={lang}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading': {
            // The version is the `h2` above, so the headings of the notes start at `h3`.
            const Heading = block.level <= 3 ? 'h3' : 'h4';
            return <Heading key={i}>{inline(block.inlines)}</Heading>;
          }
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </List>
            );
          }
          case 'code':
            return (
              <pre key={i}>
                <code>{block.text}</code>
              </pre>
            );
          default:
            return <p key={i}>{inline(block.inlines)}</p>;
        }
      })}
    </div>
  );
}
