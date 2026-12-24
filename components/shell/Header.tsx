import type { ReactNode } from 'react';
import { DownloadButton } from '@/components/ui/Button';
import * as icons from '@/components/ui/icons';
import { Soon } from '@/components/ui/Soon';
import { descriptions, shellText, type MenuGroup, type NavId } from '@/content/nav';
import type { PageId } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { isVisible, navItem, visibleDirect, visibleMenu } from '@/lib/nav';
import { pathFor } from '@/lib/seo';
import { pendingClaims } from '@/lib/soon';
import { Brand } from './Brand';
import { LanguageLink } from './LanguageLink';
import { MegaMenu } from './MegaMenu';
import { MobileMenu } from './MobileMenu';
import { ThemeControl } from './ThemeControl';

const ICONS: Partial<Record<NavId, () => ReactNode>> = {
  'meeting-actions': icons.TicketIcon,
  'meeting-notes': icons.FileIcon,
  dictation: icons.MicrophoneIcon,
  launcher: icons.SearchIcon,
  models: icons.ProcessorIcon,
  integrations: icons.AppIcon,
  download: icons.DownIcon,
  changelog: icons.ReplayIcon,
  docs: icons.InfoIcon,
  faq: icons.PeopleIcon,
  privacy: icons.LockIcon,
  security: icons.ShieldIcon,
  legal: icons.CheckCircleIcon,
  about: icons.PersonIcon,
  source: icons.KeyIcon,
};

type Place = { locale: Locale; page: PageId };

/** A link of the menus. The one to the page itself says so. */
function MenuLink({
  locale,
  page,
  id,
  className,
  children,
}: Place & { id: NavId; className: string; children?: ReactNode }) {
  const { label, href } = navItem(locale, id);
  return (
    <a className={className} href={href} aria-current={id === page ? 'page' : undefined}>
      {children ?? label}
    </a>
  );
}

/** An entry of a panel: its name, with the icon and the line that the copy deck gives it. */
function PanelLink({ id, ...place }: Place & { id: NavId }) {
  const description = descriptions[id]?.text[place.locale];
  const claims = pendingClaims(descriptions[id]?.claims ?? []);
  // The line about models names released ways to write notes too, so the sign says which one is not.
  const about = claims.includes('writer-own-endpoint')
    ? shellText.soonOwnEndpoint[place.locale]
    : undefined;
  const Icon = ICONS[id];
  if (!description) return <MenuLink {...place} id={id} className="mi" />;
  return (
    <MenuLink {...place} id={id} className="mi">
      {Icon ? (
        <span className="mi-icon">
          <Icon />
        </span>
      ) : null}
      <span className="mi-text">
        <span className="mi-name">{navItem(place.locale, id).label}</span>
        <span className="mi-hint">{description}</span>
        <Soon locale={place.locale} claims={claims} about={about} />
      </span>
      {Icon ? null : <icons.RightIcon />}
    </MenuLink>
  );
}

/**
 * An entry of the phone menu, which has no room for the line of the panel. It keeps the sign of an entry
 * that no release has yet; "Models" alone promises nothing, so the sign of its line stays in the panel.
 */
function PhoneLink({ id, ...place }: Place & { id: NavId }) {
  const claims = pendingClaims(descriptions[id]?.claims ?? []);
  return (
    <MenuLink {...place} id={id} className="mnav-link">
      {navItem(place.locale, id).label}
      {claims.includes('writer-own-endpoint') ? null : (
        <Soon locale={place.locale} claims={claims} />
      )}
    </MenuLink>
  );
}

/** The lists of one group, each under its title. `prefix` keeps the ids of the two menus apart. */
function Columns({
  group,
  prefix,
  className,
  children,
  locale,
}: {
  group: MenuGroup;
  prefix: string;
  className: string;
  children: (id: NavId) => ReactNode;
  locale: Locale;
}) {
  return group.columns.map(({ title, items }, index) => {
    const titleId = `${prefix}-${group.id}-${index}`;
    return (
      <div className={className} key={titleId}>
        <p className="menu-title" id={titleId}>
          {title[locale]}
        </p>
        <ul aria-labelledby={titleId}>
          {items.map((id) => (
            <li key={id}>{children(id)}</li>
          ))}
        </ul>
      </div>
    );
  });
}

/**
 * The header of every v7 page, with the skip link before it; the page has a `<main id="main">`. Needs
 * `styles/shell.css`. The menus show published pages only: `groups` and `direct` are for the test page,
 * which shows them all. The motion control is in the footer only (owner decision of 2026-12-13). The
 * download buttons carry no Beta label (owner decision 2026-12-19).
 */
export function Header({
  locale,
  page,
  download,
  groups = visibleMenu(),
  direct = visibleDirect(),
}: Place & {
  /** Where the download button goes. */
  download: { href: string };
  groups?: readonly MenuGroup[];
  direct?: readonly PageId[];
}) {
  const place = { locale, page };
  const label = shellText.mainNav[locale];
  const downloadLabel = shellText.download[locale];
  // On a phone the button that fetches the file leads here; the Download page itself keeps the file.
  const phone =
    page !== 'download' && isVisible('download') ? pathFor(locale, 'download') : undefined;
  return (
    <>
      <a className="skip" href="#main">
        {getMessages(locale).a11y.skip}
      </a>
      <header className="nav">
        <div className="wrap nav-bar">
          <Brand locale={locale} />

          {groups.length + direct.length > 0 ? (
            <MegaMenu
              label={label}
              groups={groups.map((group) => ({
                id: group.id,
                label: group.label[locale],
                panel: (
                  <div className="wrap mega-grid" data-columns={group.columns.length}>
                    {group.hub ? (
                      <div className="mega-hub">
                        <PanelLink {...place} id={group.hub} />
                      </div>
                    ) : null}
                    <Columns group={group} prefix="panel" className="mega-col" locale={locale}>
                      {(id) => <PanelLink {...place} id={id} />}
                    </Columns>
                  </div>
                ),
              }))}
            >
              {direct.map((id) => (
                <li key={id}>
                  <MenuLink {...place} id={id} className="nav-top" />
                </li>
              ))}
            </MegaMenu>
          ) : null}

          <div className="tools">
            <LanguageLink {...place} />
            <ThemeControl locale={locale} />
            <DownloadButton {...download} label={downloadLabel} page={phone} small />
            <MobileMenu
              button={
                <>
                  <span className="when-closed">
                    <icons.MenuIcon />
                    <span className="sr">{shellText.menuOpen[locale]}</span>
                  </span>
                  <span className="when-open">
                    <icons.CloseIcon />
                    <span className="sr">{shellText.menuClose[locale]}</span>
                  </span>
                </>
              }
            >
              <nav className="mnav-panel" aria-label={label}>
                {groups.map((group) => (
                  <details className="mnav-group" key={group.id}>
                    <summary className="mnav-row">
                      {group.label[locale]}
                      <icons.DownIcon />
                    </summary>
                    {group.hub ? (
                      <MenuLink {...place} id={group.hub} className="mnav-link mnav-hub">
                        {navItem(locale, group.hub).label}
                        <icons.RightIcon />
                      </MenuLink>
                    ) : null}
                    <Columns group={group} prefix="phone" className="mnav-col" locale={locale}>
                      {(id) => <PhoneLink {...place} id={id} />}
                    </Columns>
                  </details>
                ))}
                {direct.map((id) => (
                  <MenuLink key={id} {...place} id={id} className="mnav-row" />
                ))}
                <div className="mnav-download">
                  <DownloadButton {...download} label={downloadLabel} page={phone} />
                </div>
                <div className="mnav-tools">
                  <LanguageLink {...place} />
                  <ThemeControl locale={locale} />
                </div>
              </nav>
            </MobileMenu>
          </div>
        </div>
      </header>
    </>
  );
}
