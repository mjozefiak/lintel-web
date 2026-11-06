import { describe, expect, it } from 'vitest';
import { claims, launchBlockers, type Claim } from '@/content/claims';
import { en } from '@/content/en';
import { facts, getFact } from '@/content/facts';
import { pl } from '@/content/pl';
import type { Messages } from '@/content/messages';

const catalogs: Record<string, Messages> = { en, pl };

function resolve(root: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[part];
    return undefined;
  }, root);
}

describe('facts', () => {
  it('have an id, a value, a source and a measurement date', () => {
    for (const fact of facts) {
      expect(fact.id, 'id').not.toBe('');
      expect(fact.value, `${fact.id} value`).not.toBe('');
      expect(fact.source.trim(), `${fact.id} source`).not.toBe('');
      expect(fact.measuredOn, `${fact.id} date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('are unique and every fact the messages reference exists', () => {
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length);
    for (const [name, messages] of Object.entries(catalogs)) {
      const refs = [...messages.stats, ...messages.around.performance].map((s) => s.fact);
      for (const id of refs) expect(() => getFact(id), `${name}: ${id}`).not.toThrow();
    }
  });
});

describe('claims', () => {
  it('have unique ids and a source', () => {
    expect(new Set(claims.map((c) => c.id)).size).toBe(claims.length);
    for (const claim of claims) expect(claim.source.trim(), claim.id).not.toBe('');
  });

  it('point at keys that exist in both locales', () => {
    for (const claim of claims) {
      for (const [name, messages] of Object.entries(catalogs)) {
        expect(resolve(messages, claim.key), `${name}: ${claim.key}`).toBeDefined();
      }
    }
  });

  it('keep planned and assumption claims inside the FAQ or the privacy section', () => {
    const allowed = /^(faq|privacy)\./;
    for (const claim of claims.filter((c) => c.status === 'planned' || c.status === 'assumption')) {
      expect(claim.key, `${claim.id} is ${claim.status}`).toMatch(allowed);
    }
  });

  it('lists what still blocks the launch (the Phase 3.1 gate must end empty)', () => {
    const blockers: Claim[] = launchBlockers();
    expect(blockers.every((c) => c.status !== 'shipped')).toBe(true);
    expect(launchBlockers([{ id: 'x', key: 'hero.lead', source: 's', status: 'shipped' }])).toEqual(
      [],
    );
  });
});

describe('copy limits', () => {
  it('has a manifesto short enough for the generated per-word delays', () => {
    for (const [name, messages] of Object.entries(catalogs)) {
      expect(messages.manifesto.split(/\s+/).length, name).toBeLessThanOrEqual(90);
    }
  });

  it('has the same number of list items in both locales', () => {
    expect(pl.faq.items).toHaveLength(en.faq.items.length);
    expect(pl.privacy.items).toHaveLength(en.privacy.items.length);
    expect(pl.install.steps).toHaveLength(en.install.steps.length);
  });
});

describe('layout stability', () => {
  it('does not use content-visibility, whose guessed sizes make the page jump while scrolling', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/content-visibility\s*:\s*auto/);
    expect(css).not.toMatch(/contain-intrinsic-size/);
  });
});
