import type { ReactNode } from 'react';

/**
 * The icons of the v7 prototype, drawn on a 20 px grid. Each is its own export, so a page or a script
 * only carries the ones it uses. They are decoration: the text next to them says what they mean. The
 * theme icons are in `components/shell/ShellIcon.tsx`.
 */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="ic"
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const MailIcon = () => (
  <Icon>
    <rect x="2.5" y="4" width="15" height="12" rx="2" />
    <path d="M3 5.5l7 5.5 7-5.5" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon>
    <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
    <path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
  </Icon>
);

export const TicketIcon = () => (
  <Icon>
    <path d="M2.5 7V5.5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1V7a2.5 2.5 0 0 0 0 5v1.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V12a2.5 2.5 0 0 0 0-5z" />
    <path d="M12.5 5v1.5M12.5 9.25v1.5M12.5 13.5V15" />
  </Icon>
);

export const LockIcon = () => (
  <Icon>
    <rect x="4.5" y="9" width="11" height="8" rx="2" />
    <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
  </Icon>
);

export const ShieldIcon = () => (
  <Icon>
    <path d="M10 2.5l6 2.3v4.6c0 3.9-2.6 6.6-6 8.1-3.4-1.5-6-4.2-6-8.1V4.8z" />
  </Icon>
);

export const CheckCircleIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="7.5" />
    <path d="M6.8 10.2l2.2 2.2 4.2-4.6" />
  </Icon>
);

export const PersonIcon = () => (
  <Icon>
    <circle cx="10" cy="7" r="3" />
    <path d="M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" />
  </Icon>
);

export const PeopleIcon = () => (
  <Icon>
    <circle cx="7.5" cy="7.5" r="2.6" />
    <circle cx="14" cy="8" r="2" />
    <path d="M2.8 16c.5-2.6 2.4-4 4.7-4s4.2 1.4 4.7 4M12.8 12.2c2.1 0 3.8 1.2 4.3 3.8" />
  </Icon>
);

export const InfoIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="7.5" />
    <path d="M10 9v5M10 6.3v.2" />
  </Icon>
);

export const SearchIcon = () => (
  <Icon>
    <circle cx="8.5" cy="8.5" r="5.5" />
    <path d="M13 13l4.5 4.5" />
  </Icon>
);

export const MicrophoneIcon = () => (
  <Icon>
    <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" />
    <path d="M5 9.5a5 5 0 0 0 10 0M10 14.5v3" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l8 8M14 6l-8 8" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
  </Icon>
);

export const DashIcon = () => (
  <Icon>
    <path d="M6 10h8" />
  </Icon>
);

export const DownIcon = () => (
  <Icon>
    <path d="M5.5 8l4.5 4.5L14.5 8" />
  </Icon>
);

export const UpIcon = () => (
  <Icon>
    <path d="M10 16V4.5M5 9.5l5-5 5 5" />
  </Icon>
);

export const RightIcon = () => (
  <Icon>
    <path d="M8 5.5l4.5 4.5L8 14.5" />
  </Icon>
);

export const UpDownIcon = () => (
  <Icon>
    <path d="M7 8l3-3 3 3M7 12l3 3 3-3" />
  </Icon>
);

export const FileIcon = () => (
  <Icon>
    <path d="M5.5 2.5h6l4 4v11h-10z" />
    <path d="M11.5 2.5v4h4" />
  </Icon>
);

export const ClipboardIcon = () => (
  <Icon>
    <rect x="4.5" y="4" width="11" height="13.5" rx="2" />
    <rect x="7.5" y="2.5" width="5" height="3" rx="1" />
  </Icon>
);

export const AppIcon = () => (
  <Icon>
    <rect x="3.5" y="3.5" width="13" height="13" rx="3.5" />
    <path d="M7 10h6" />
  </Icon>
);

export const MenuIcon = () => (
  <Icon>
    <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />
  </Icon>
);

export const PauseIcon = () => (
  <Icon>
    <path d="M7.5 5v10M12.5 5v10" />
  </Icon>
);

export const PlayIcon = () => (
  <Icon>
    <path d="M7 4.8v10.4l8.2-5.2z" />
  </Icon>
);

export const ReplayIcon = () => (
  <Icon>
    <path d="M4.5 10a5.5 5.5 0 1 0 1.7-4M4.5 3.5V6.5h3" />
  </Icon>
);

export const SkipIcon = () => (
  <Icon>
    <path d="M5 5l6 5-6 5zM14.5 5v10" />
  </Icon>
);

export const ProcessorIcon = () => (
  <Icon>
    <rect x="5" y="5" width="10" height="10" rx="2" />
    <path d="M8 2.5V5M12 2.5V5M8 15v2.5M12 15v2.5M2.5 8H5M2.5 12H5M15 8h2.5M15 12h2.5" />
  </Icon>
);

export const GlobeIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="7.5" />
    <path d="M2.5 10h15M10 2.5c2.4 2.1 3.5 4.6 3.5 7.5s-1.1 5.4-3.5 7.5c-2.4-2.1-3.5-4.6-3.5-7.5S7.6 4.6 10 2.5z" />
  </Icon>
);

export const WebhookIcon = () => (
  <Icon>
    <path d="M3 10h9.5M9 6.5L12.5 10 9 13.5" />
    <circle cx="15.5" cy="10" r="2" />
  </Icon>
);

export const KeyIcon = () => (
  <Icon>
    <circle cx="7" cy="10" r="3.5" />
    <path d="M10.5 10H17.5M15 10v2.5" />
  </Icon>
);
