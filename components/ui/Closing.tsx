import type { ReactNode } from 'react';
import { homeCopy } from '@/content/copy';
import type { Locale } from '@/lib/i18n';
import { SectionHead } from './SectionHead';

/**
 * The end of a page that asks for the download, the same on every page and in the middle of it. Its title
 * and its sentence are those of home (`pages.home.download`). A page about something that a release already
 * does in a meeting passes `meeting` for the title that names one. `children` stands first in the section.
 */
export function Closing({
  locale,
  id,
  eyebrow,
  download,
  release,
  meeting = false,
  children,
}: {
  locale: Locale;
  id?: string;
  eyebrow?: string;
  download: ReactNode;
  release: ReactNode;
  meeting?: boolean;
  children?: ReactNode;
}) {
  const copy = homeCopy[locale].download;
  return (
    <section className="band" id={id} data-section="download" aria-labelledby="h-download">
      {children}
      <div className="wrap closing">
        <SectionHead
          id="h-download"
          eyebrow={eyebrow}
          title={meeting ? copy.title : copy.titleOther}
          lead={copy.text}
        />
        <div className="actions">{download}</div>
        {release}
      </div>
    </section>
  );
}
