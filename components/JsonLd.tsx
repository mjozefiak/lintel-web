import { serializeJsonLd } from '@/lib/jsonld';

/** Structured data is inert text (not executed), so it needs no CSP hash. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
