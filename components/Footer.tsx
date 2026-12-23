import type { Messages } from '@/content/messages';
import type { Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

export function Footer({
  messages,
  repo,
  locale,
}: {
  messages: Messages;
  repo: string;
  locale: Locale;
}) {
  const { footer, a11y, nav } = messages;
  const base = `https://github.com/${repo}`;
  return (
    <footer data-screen="land-footer">
      <div className="wrap">
        <p>© 2026 {nav.brand} · MIT</p>
        <nav aria-label={a11y.footerNav}>
          <a href={base} rel="noopener">
            {footer.github}
          </a>
          <a href={`${base}/releases`} rel="noopener">
            {footer.releases}
          </a>
          <a href={`${base}/blob/main/LICENSE`} rel="noopener">
            {footer.license}
          </a>
          <a href={`${base}/blob/main/Resources/THIRD_PARTY_NOTICES.txt`} rel="noopener">
            {footer.notices}
          </a>
          <a href={`${pathFor(locale, 'home')}#privacy`}>{footer.privacy}</a>
          <a href={pathFor(locale, 'legal')}>{footer.legal}</a>
        </nav>
      </div>
      <div className="mark" aria-hidden="true">
        lintel
      </div>
    </footer>
  );
}
