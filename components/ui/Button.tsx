import type { ComponentProps, ReactNode } from 'react';
import { RightIcon } from './icons';

/** A link that looks like a button. `primary` is for the one main action of a view. */
export function LinkButton({
  variant = 'primary',
  small = false,
  children,
  ...link
}: {
  variant?: 'primary' | 'secondary';
  small?: boolean;
  children: ReactNode;
} & Omit<ComponentProps<'a'>, 'className' | 'children'>) {
  return (
    <a className={`btn btn-${variant}${small ? ' btn-small' : ''}`} {...link}>
      {children}
    </a>
  );
}

/**
 * The download link. It carries no Beta label (owner decision 2026-12-19). On a phone or a tablet a file
 * for a Mac is of no use, so a button that fetches one leads to `page`, the Download page, there. Both links
 * are in the markup and `styles/base.css` shows one, without a script and without asking for the browser.
 */
export function DownloadButton({
  href,
  label,
  small,
  page,
}: {
  href: string;
  label: string;
  small?: boolean;
  page?: string;
}) {
  const phone = page && href.endsWith('.dmg') ? page : undefined;
  const button = (to: string, shows?: 'file' | 'page') => (
    <LinkButton href={to} small={small} rel="noopener" data-download={shows}>
      <span>{label}</span>
    </LinkButton>
  );
  if (!phone) return button(href);
  return (
    <>
      {button(href, 'file')}
      {button(phone, 'page')}
    </>
  );
}

/** A small button inside a demo or a page tool, for example Pause or Replay. */
export function ControlButton({
  icon,
  children,
  ...button
}: { icon?: ReactNode; children: ReactNode } & Omit<
  ComponentProps<'button'>,
  'className' | 'type' | 'children'
>) {
  return (
    <button className="ctl" type="button" {...button}>
      {icon}
      <span>{children}</span>
    </button>
  );
}

/** A text link with an arrow, under a section's lead. */
export function MoreLink({
  href,
  children,
  ...link
}: { children: ReactNode } & Omit<ComponentProps<'a'>, 'className' | 'children'>) {
  return (
    <a className="more" href={href} {...link}>
      {children} <RightIcon />
    </a>
  );
}
