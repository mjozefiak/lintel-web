import type { Messages } from '@/content/messages';

export function Footer({ messages, repo }: { messages: Messages; repo: string }) {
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
          <a href={`${base}/blob/main/THIRD_PARTY_NOTICES.txt`} rel="noopener">
            {footer.notices}
          </a>
          <a href="#privacy">{footer.privacy}</a>
        </nav>
      </div>
      <div className="mark" aria-hidden="true">
        lintel
      </div>
    </footer>
  );
}
