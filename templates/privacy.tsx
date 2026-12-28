import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/privacy.css';
import { CornerHum } from '@/components/hum/Seat';
import { JsonLd } from '@/components/JsonLd';
import { Boot } from '@/components/islands/Boot';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { SectionHead } from '@/components/ui/SectionHead';
import { privacyCopy } from '@/content/copy';
import type { PrivacyBlock } from '@/content/privacy';
import type { Locale } from '@/lib/i18n';
import { getRelease } from '@/lib/release';
import { Blocks, LeaveTable, privacyGraph, privacyMetadata, Updated } from './privacy-parts';

/**
 * The privacy policy in the v7 look (step 3.1, SHAPE-v6 3.3): the short answer first, what stays, the table
 * of what can leave, then the rest. A text page like the legal one (`templates/legal.tsx`): one column of
 * sections with the same headings, and Hum only in the back-to-top button (spec, "Hum and the sound band").
 * The text is the same as in today's look (`content/<locale>/privacy.ts`); only `templates/privacy-route.ts`
 * chooses between the two.
 */
export function privacyRoute(locale: Locale) {
  return {
    generateMetadata: () => privacyMetadata(locale),
    Page: () => <PrivacyPage locale={locale} />,
  };
}

/** The blocks of a section in groups: each `h3` starts one. */
function groups(blocks: readonly PrivacyBlock[]): PrivacyBlock[][] {
  const result: PrivacyBlock[][] = [];
  for (const block of blocks) {
    if (block.t === 'h3' || result.length === 0) result.push([]);
    result[result.length - 1]!.push(block);
  }
  return result;
}

function Cards({ blocks }: { blocks: readonly PrivacyBlock[] }) {
  return (
    <div className="policy-cards">
      {groups(blocks).map((group, i) => (
        <div className="policy-card policy-text" key={i}>
          <Blocks blocks={group} />
        </div>
      ))}
    </div>
  );
}

async function PrivacyPage({ locale }: { locale: Locale }) {
  const copy = privacyCopy[locale];
  const release = await getRelease();
  return (
    <>
      <JsonLd data={privacyGraph(locale)} />
      <Header locale={locale} page="privacy" download={{ href: release.dmgUrl }} />
      <main id="main" className="policy">
        <section className="band policy-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead
              level={1}
              id="h-page"
              eyebrow={copy.eyebrow}
              title={copy.title}
              lead={copy.tagline}
            />
            <div className="policy-text policy-answer">
              {copy.intro.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
            <ul className="policy-facts">
              <li>
                <Updated locale={locale} />
              </li>
              {copy.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
        </section>

        <div className="band">
          <div className="wrap policy-doc">
            <section data-section="stays" aria-labelledby="h-stays">
              <SectionHead id="h-stays" title={copy.stays.heading} />
              <Cards blocks={copy.stays.blocks} />
            </section>

            <section data-section="leave" aria-labelledby="h-leave">
              <SectionHead id="h-leave" title={copy.leave.heading} />
              <LeaveTable
                leave={copy.leave}
                labelledBy="h-leave"
                boxClass="policy-table-box"
                tableClass="policy-table"
              />
              <Cards blocks={copy.leave.blocks} />
            </section>

            {copy.rest.map(({ heading, blocks }, i) => (
              <section aria-labelledby={`h-rest-${i + 1}`} key={heading}>
                <SectionHead id={`h-rest-${i + 1}`} title={heading} />
                <div className="policy-text">
                  <Blocks blocks={blocks} />
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer locale={locale} page="privacy" cornerSeat={<CornerHum />} />
      <Boot />
    </>
  );
}
