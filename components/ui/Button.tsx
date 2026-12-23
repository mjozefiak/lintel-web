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

/** The download link. It carries no Beta label (owner decision 2026-12-19). */
export function DownloadButton({
  href,
  label,
  small,
}: {
  href: string;
  label: string;
  small?: boolean;
}) {
  return (
    <LinkButton href={href} small={small} rel="noopener">
      <span>{label}</span>
    </LinkButton>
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
