import type { ComponentProps, ReactNode } from 'react';
import { BetaChip } from './Chip';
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
 * The download link. `beta` is the label of a pre-release and `null` for a stable one; it is required, so
 * no page can forget it (R10).
 */
export function DownloadButton({
  href,
  label,
  beta,
  small,
}: {
  href: string;
  label: string;
  beta: string | null;
  small?: boolean;
}) {
  return (
    <LinkButton href={href} small={small} rel="noopener">
      <span>
        {label}
        {beta ? ' ' : null}
      </span>
      {beta ? <BetaChip label={beta} /> : null}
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
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="more" href={href}>
      {children} <RightIcon />
    </a>
  );
}
