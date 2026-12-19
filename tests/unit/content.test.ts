import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { claims, launchBlockers, productClaims, type Claim } from '@/content/claims';
import { en } from '@/content/en';
import { facts, getFact } from '@/content/facts';
import { pl } from '@/content/pl';
import type { Messages } from '@/content/messages';

const catalogs: Record<string, Messages> = { en, pl };

const repoRoot = new URL('../../', import.meta.url);

/**
 * What `verifiedIn` has to look like (ADR 0005). An app claim names the release tag it was checked on.
 * A site claim names the deployed commit and at least one test file that exists in this repository.
 */
function verifiedInProblems(
  claim: Pick<Claim, 'id' | 'subject' | 'verifiedIn'>,
  exists: (file: string) => boolean = (file) =>
    ['tests/e2e/', 'tests/unit/', ''].some((dir) => existsSync(new URL(dir + file, repoRoot))),
): string[] {
  const text = claim.verifiedIn?.trim() ?? '';
  if (!text) return [`${claim.id}: verifiedIn is empty`];
  if (claim.subject !== 'site') {
    return /^v\d/.test(text)
      ? []
      : [`${claim.id}: an app claim's verifiedIn starts with the release tag`];
  }
  const files = text.match(/[\w./-]+\.(?:spec|test)\.ts/g) ?? [];
  if (files.length === 0) return [`${claim.id}: a site claim's verifiedIn lists its test files`];
  return files.filter((file) => !exists(file)).map((file) => `${claim.id}: ${file} does not exist`);
}

function resolve(root: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[part];
    return undefined;
  }, root);
}

describe('facts', () => {
  it('names 48 GB for local follow-ups, never the 32 GB threshold of the code', () => {
    // L0 decision 2026-12-18 (PR #26), STAGES-PROPOSAL.md "Model na Macu": the page says 48 GB
    // until a Mac with 32 GB passes a release test. 32 GB describes the app code only.
    expect(getFact('local-follow-up-memory')).toMatchObject({ value: '48', unit: 'GB' });
    expect(JSON.stringify([en, pl])).not.toMatch(/32[\s\u00A0\u202F]?GB/i);
  });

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
        for (const key of claim.keys) {
          expect(resolve(messages, key), `${name}: ${key}`).toBeDefined();
        }
      }
    }
  });

  it('keep planned and assumption claims inside the FAQ or the privacy section', () => {
    const allowed = /^(faq|privacy)\./;
    for (const claim of claims.filter((c) => c.status === 'planned' || c.status === 'assumption')) {
      for (const key of claim.keys) expect(key, `${claim.id} is ${claim.status}`).toMatch(allowed);
    }
  });

  it('keeps the meeting claims unreleased until verifiedIn names a published app release', () => {
    // L0 decision 2026-12-18 (PR #26): P10 in APP-LAUNCH-SCOPE.md is a pointer, not a verification.
    for (const id of ['hero-notes', 'record', 'record-audio-deleted']) {
      const claim = claims.find((c) => c.id === id)!;
      expect(claim.status === 'unreleased' || Boolean(claim.verifiedIn?.trim()), id).toBe(true);
    }
  });

  it('has no shipped product claim without verifiedIn', () => {
    // L0 decision 2026-12-18 (PR #26), ADR 0005: shipped means in a published release and checked there.
    // Mutation: delete `verifiedIn` from any shipped claim in content/claims.ts and this test fails.
    // Catalogue claims follow the route and fact rules of the launch gate, so only product claims are listed.
    const missing = productClaims
      .filter((claim) => claim.status === 'shipped' && !claim.verifiedIn?.trim())
      .map((claim) => claim.id);
    expect(missing).toEqual([]);
  });

  it('writes verifiedIn as a release tag for the app and as test files for the site', () => {
    for (const claim of productClaims.filter((c) => c.verifiedIn !== undefined)) {
      expect(verifiedInProblems(claim), claim.id).toEqual([]);
    }
  });

  it('marks only claims about the site with subject: site', () => {
    expect(
      productClaims.filter((claim) => claim.subject === 'site').map((claim) => claim.id),
    ).toEqual(['site-no-trackers', 'site-motion']);
  });

  it('rejects verifiedIn that does not fit the claim subject', () => {
    const exists = (file: string) => file === 'smoke.spec.ts';
    const app = { id: 'a', subject: undefined };
    const site = { id: 's', subject: 'site' } as const;
    expect(
      verifiedInProblems({ ...app, verifiedIn: 'v0.1.0-beta.2: kod i testy' }, exists),
    ).toEqual([]);
    expect(verifiedInProblems({ ...app, verifiedIn: 'beta 2: kod' }, exists)).toHaveLength(1);
    expect(verifiedInProblems({ ...app, verifiedIn: ' ' }, exists)).toHaveLength(1);
    expect(
      verifiedInProblems({ ...site, verifiedIn: 'site abc1234: smoke.spec.ts' }, exists),
    ).toEqual([]);
    expect(
      verifiedInProblems({ ...site, verifiedIn: 'site abc1234: missing.spec.ts' }, exists),
    ).toEqual(['s: missing.spec.ts does not exist']);
    expect(verifiedInProblems({ ...site, verifiedIn: 'v0.1.0-beta.2: kod' }, exists)).toHaveLength(
      1,
    );
  });

  it('blocks unshipped claims other than coming', () => {
    const base = { id: 'x', keys: [], source: 's' } satisfies Omit<Claim, 'status'>;
    const statuses: Claim['status'][] = [
      'shipped',
      'unreleased',
      'shipped-at-launch',
      'planned',
      'assumption',
      'coming',
    ];
    expect(
      launchBlockers(statuses.map((status) => ({ ...base, status }))).map((c) => c.status),
    ).toEqual(['unreleased', 'shipped-at-launch', 'planned', 'assumption']);
  });
});

describe('copy about models and privacy', () => {
  // Cloud models for notes and dictation tidying exist since v0.1.0-beta.2 (CHANGELOG.md:16, :33).
  // The page may not go back to "only local models", "other models are planned" or "never".
  const faqItem = (index: number) =>
    claims.filter((c) => c.keys.includes('faq.items') && c.items?.includes(index));

  it('covers the audio and model-choice FAQ answers with an unreleased claim until the app is checked', () => {
    // ADR 0005: `shipped` needs someone to have checked the feature in the running app. The code and tests
    // on the tag are not that check, so the sentences stay on the page and only the launch is blocked.
    for (const index of [0, 3]) {
      const covering = faqItem(index);
      expect(covering.length, `faq item ${index} has no claim`).toBeGreaterThan(0);
      for (const claim of covering) {
        expect(claim.id, `item ${index}`).toBe('cloud-models');
        expect(claim.status, `${claim.id} on item ${index}`).toBe('unreleased');
      }
    }
    expect(launchBlockers().map((c) => c.id)).toContain('cloud-models');
  });

  it('uses the owner-approved short wording for the slogan, in both languages and everywhere it stands', () => {
    // Owner, 2026-12-19: the eyebrow and the title of the home page, with the page title and the manifest.
    expect(en.hero.eyebrow).toBe('Meeting notes. Local first.');
    expect(pl.hero.eyebrow).toBe('Notatki ze spotkań. Najpierw lokalnie.');
    expect(en.meta.title).toBe('Lintel: Meeting notes. Local first.');
    expect(pl.meta.title).toBe('Lintel: Notatki ze spotkań. Najpierw lokalnie.');
    for (const [name, messages] of Object.entries(catalogs)) {
      expect(
        JSON.stringify(messages).match(/notes that stay on your Mac|które zostają na Twoim Macu/i),
        name,
      ).toBeNull();
    }
  });

  it('keeps the hero lead to one short statement that everything is on the Mac by default', () => {
    expect(en.hero.lead).toBe(
      'Records, tells speakers apart, writes notes. By default, everything stays on your Mac.',
    );
    expect(pl.hero.lead).toBe(
      'Nagrywa, rozróżnia mówców, pisze notatki. Domyślnie wszystko na Twoim Macu.',
    );
  });

  it('says on the privacy card that models are local until you choose otherwise, and a cloud model gets text, never audio', () => {
    expect(en.privacy.items[1]?.title).toBe('Local until you choose otherwise.');
    expect(pl.privacy.items[1]?.title).toBe('Lokalnie, dopóki nie wybierzesz inaczej.');
    expect(en.privacy.items[1]?.text).toBe(
      'Prefer a cloud model? It gets the text, never the audio.',
    );
    expect(pl.privacy.items[1]?.text).toBe('Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.');
  });

  it('answers the audio and model-choice FAQ in one or two short sentences', () => {
    expect(en.faq.items[0]?.answer).toBe(
      'Not by default. A cloud model, if you choose one, gets the transcript with names, never the audio.',
    );
    expect(pl.faq.items[0]?.answer).toBe(
      'Domyślnie nie. Model w chmurze, jeśli go wybierzesz, dostanie transkrypt z imionami, nigdy dźwięk.',
    );
    expect(en.faq.items[3]?.answer).toBe(
      'Yes. Download one to your Mac, or connect a cloud model through your own account.',
    );
    expect(pl.faq.items[3]?.answer).toBe(
      'Tak. Pobierz go na Maca albo podłącz chmurę przez własne konto.',
    );
  });

  it('names the exception to "stays on your Mac" on the legal page in one sentence: a cloud model gets text, never audio', () => {
    const text = (messages: Messages) => messages.legal.sections.map((s) => s.text).join(' ');
    expect(text(en)).toContain('A cloud model, if you choose one, gets the text, never the audio.');
    expect(text(pl)).toContain(
      'Model w chmurze, jeśli go wybierzesz, dostanie tekst, nigdy dźwięk.',
    );
  });

  it('says that the recording is encrypted and, by default, deleted after transcription', () => {
    expect(en.features.record.bullets[1]).toBe(
      'Encrypted. Deleted after transcription by default.',
    );
    expect(pl.features.record.bullets[1]).toBe('Zaszyfrowane. Domyślnie znika po transkrypcji.');
  });

  it('says that dictation tidying is optional and makes no claim about saving dictations', () => {
    expect(en.features.dictate.text).not.toMatch(/a model on your mac removes/i);
    expect(pl.features.dictate.text).not.toMatch(/model na Twoim Macu usuwa/i);
    expect(en.features.dictate.text).toBe(
      'Hold a key, speak, let go. The text lands where your cursor is. Turn on tidying up and the “um”s disappear.',
    );
    expect(pl.features.dictate.text).toBe(
      'Przytrzymaj klawisz, mów, puść. Tekst ląduje tam, gdzie kursor. Włącz porządkowanie, a „yyy” zniknie.',
    );
    // Neither the old false sentence nor the short one that replaced it (not on the owner's list) may return.
    expect(en.features.dictate.text).not.toMatch(/saved as a note|saved as notes|also saved/i);
    expect(pl.features.dictate.text).not.toMatch(
      /zapisuje się też jako notatka|zapisują się też jako notatki|zapisują się/i,
    );
  });

  it('says what the clipboard skips instead of promising that no password is ever saved', () => {
    expect(en.around.clipboard.note).toBe(
      'Encrypted. Skips passwords hidden by a password manager.',
    );
    expect(pl.around.clipboard.note).toBe(
      'Zaszyfrowany. Pomija hasła ukryte przez menedżer haseł.',
    );
  });

  it('shows the recording limit as a limit, with no claim about what happens at that length', () => {
    expect(en.stats[0]?.fact).toBe('meeting-length');
    expect(en.stats[0]?.caption).toBe('One recording can run this long.');
    expect(pl.stats[0]?.caption).toBe('Tyle zmieści jedno nagranie.');
    expect(JSON.stringify(en.stats)).not.toMatch(/written up/i);
    expect(JSON.stringify(pl.stats)).not.toMatch(/opisane/i);
  });

  it('says nothing about a speaker limit by length, and does not mention the dictionary (the app does not send it)', () => {
    for (const [name, messages] of Object.entries(catalogs)) {
      expect(JSON.stringify(messages).match(/dictionar|vocabular|słownik/i), name).toBeNull();
      expect(JSON.stringify(messages).match(/90 min|longer than|dłuższym niż/i), name).toBeNull();
    }
  });

  it('does not call a claim shipped in a note when it is not', () => {
    // `plugin-catalog` once said "the shipped claim `cloud-models`" while `cloud-models` is unreleased.
    // Mutation: put that sentence back into the `plugin-catalog` note and this test fails.
    for (const claim of claims) {
      for (const [, id] of (claim.note ?? '').matchAll(/\bshipped claims? `([a-z0-9-]+)`/g)) {
        const named = claims.find((c) => c.id === id);
        expect(named, `${claim.id} names the unknown claim ${id}`).toBeDefined();
        expect(named?.status, `${claim.id} calls ${id} shipped`).toBe('shipped');
      }
    }
  });

  it('keeps the planned FAQ claim on the plugin catalog, not on models', () => {
    const planned = claims.filter((c) => c.keys.includes('faq.items') && c.status === 'planned');
    expect(planned.length).toBeGreaterThan(0);
    for (const claim of planned) {
      for (const index of claim.items ?? []) {
        expect(en.faq.items[index]?.question, claim.id).toMatch(/plugin/i);
      }
    }
  });

  it('does not call cloud models planned or promise that nothing is ever sent or saved', () => {
    const stale =
      /planned|w planach|only local|tylko modeli lokalnych|today lintel uses|never saved|nigdy się nie zapisują|every dictation|każde dyktowanie|once the notes are done|gdy notatki są gotowe/i;
    for (const [name, messages] of Object.entries(catalogs)) {
      const faq = messages.faq.items.filter(
        (_, index) => !faqItem(index).some((c) => c.status === 'planned'),
      );
      const text = JSON.stringify({ ...messages, faq: { items: faq } });
      expect(text.match(stale), name).toBeNull();
    }
  });
});

describe('copy limits', () => {
  it('shows four stats in both locales, the last being the "0 uploads" default', () => {
    // L0 decision 2026-12-19: the card stays while it is true by default (beta.2 tests, fact `uploads`).
    // It goes in the step where the page advertises card actions or providers that send text (2.7).
    for (const messages of Object.values(catalogs)) {
      expect(messages.stats.map(({ fact }) => fact)).toEqual([
        'meeting-length',
        'audio-sources',
        'retention-days',
        'uploads',
      ]);
    }
    expect(en.stats[3]).toMatchObject({ label: 'uploads' });
    expect(pl.stats[3]).toMatchObject({ label: 'wysyłek' });
  });

  it('covers the "0 uploads" card with the same unreleased claim as the privacy card', () => {
    const covering = claims.filter((c) => c.keys.includes('stats.3'));
    expect(covering.map((c) => c.id)).toEqual(['local-first']);
    expect(covering[0]?.status).toBe('unreleased');
    expect(covering[0]?.keys).toContain('privacy.items');
    expect(getFact('uploads').value).toBe('0');
  });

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
