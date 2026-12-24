import sprite from './logo-sprite.generated.json';
import gemini from './marks/gemini.svg';
import googleCalendar from './marks/google-calendar.svg';
import microsoftOutlook from './marks/microsoft-outlook.svg';
import microsoftTeams from './marks/microsoft-teams.svg';

/** The largest colour marks are files, not symbols (`FILE_MARKS` in scripts/logos.mjs, ADR 0009). */
const files: Readonly<Record<string, { src: string }>> = {
  gemini,
  'google-calendar': googleCalendar,
  'microsoft-outlook': microsoftOutlook,
  'microsoft-teams': microsoftTeams,
};

type LogoReference = { slug: string; variant?: 'brand' | 'mono' };
type LogoProps = LogoReference & {
  className?: string;
  /** Name announced for a standalone mark. Omit when the name is already in adjacent text. */
  title?: string;
};

function mark({ slug, variant = 'brand' }: LogoReference) {
  if (!Object.hasOwn(sprite, slug) || (variant === 'brand' && Object.hasOwn(files, slug))) return;
  const entry = sprite[slug as keyof typeof sprite];
  const multicolor = variant === 'brand' && Boolean(entry.brand);
  const symbol = multicolor ? entry.brand : entry.mono;
  if (symbol) return { id: `lg-${slug}${multicolor ? '--brand' : ''}`, multicolor, symbol };
}

/** Render once per page, with the same slugs and variants as its Logo instances. */
export function LogoSprite({ logos }: { logos: readonly LogoReference[] }) {
  const symbols = new Map<string, string>();
  for (const logo of logos) {
    const source = mark(logo);
    if (source) symbols.set(source.id, source.symbol);
  }
  if (!symbols.size) return null;
  return (
    <svg
      className="logo-sprite"
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      dangerouslySetInnerHTML={{ __html: [...symbols.values()].join('') }}
    />
  );
}

/** Server-rendered mark. Import styles/logos.css on pages that use it. */
export function Logo({ slug, variant = 'brand', className, title }: LogoProps) {
  const file = variant === 'brand' ? files[slug] : undefined;
  if (file) {
    const name = className === `logo-${slug}` ? undefined : className;
    return (
      // `images.unoptimized` is on, so next/image would only add its script and an inline style.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={[
          'catalog-logo catalog-logo--brand catalog-logo--multicolor',
          `logo-${slug}`,
          name,
        ]
          .filter(Boolean)
          .join(' ')}
        src={file.src}
        alt={title ?? ''}
        width="28"
        height="28"
        loading="lazy"
        decoding="async"
      />
    );
  }
  const source = mark({ slug, variant });
  if (!source) return title ? <span className={className}>{title}</span> : null;

  const classes = [
    'catalog-logo',
    `catalog-logo--${variant}`,
    source.multicolor && 'catalog-logo--multicolor',
    `logo-${slug}`,
    className !== `logo-${slug}` && className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <svg
      className={classes}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      focusable="false"
      width="28"
      height="28"
    >
      <use href={`#${source.id}`} />
    </svg>
  );
}
