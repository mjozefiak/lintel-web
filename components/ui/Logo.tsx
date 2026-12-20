import sprite from './logo-sprite.generated.json';

type LogoReference = { slug: string; variant?: 'brand' | 'mono' };
type LogoProps = LogoReference & {
  className?: string;
  /** Name announced for a standalone mark. Omit when the name is already in adjacent text. */
  title?: string;
};

function mark({ slug, variant = 'brand' }: LogoReference) {
  if (!Object.hasOwn(sprite, slug)) return;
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
