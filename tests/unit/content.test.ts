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

describe('copy about models and privacy', () => {
  // Cloud models for notes and dictation tidying exist since v0.1.0-beta.2 (CHANGELOG.md:16, :33).
  // The page may not go back to "only local models", "other models are planned" or "never".
  const faqItem = (index: number) =>
    claims.filter((c) => c.key === 'faq.items' && c.items?.includes(index));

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

  it('names the speaker-separation limit from its fact, in both languages', () => {
    const limit = getFact('speaker-split-limit');
    expect(`${limit.value} ${limit.unit}`).toBe('90 min');
    expect(en.features.record.text).toContain(
      `In a meeting longer than ${limit.value} minutes it does not tell individual people apart.`,
    );
    expect(pl.features.record.text).toContain(
      `W spotkaniu dłuższym niż ${limit.value} minut nie rozróżnia poszczególnych osób.`,
    );
  });

  it('does not say that a long meeting still tells you from the others (a room has one speaker label)', () => {
    // SpeakerAssigner.channels: "Ja"/"Inni" only when the microphone and the system audio both have speech.
    expect(en.features.record.text).not.toMatch(/very long|tells you from|only tells/i);
    expect(pl.features.record.text).not.toMatch(
      /bardzo długim|odróżnia tylko|Ciebie od pozostałych/i,
    );
  });

  it('keeps the hero and the privacy card to "by default" for models on the Mac', () => {
    expect(en.hero.lead).toContain('By default it runs on models on your Mac');
    expect(pl.hero.lead).toContain('Domyślnie działa na modelach na Twoim Macu');
    expect(en.privacy.items[1]?.title).toMatch(/^By default, models run/);
    expect(pl.privacy.items[1]?.title).toMatch(/^Domyślnie modele działają/);
  });

  it('names the exception to "models only" on the legal page: a cloud model gets text, never audio', () => {
    const text = (messages: Messages) => messages.legal.sections.map((s) => s.text).join(' ');
    expect(text(en)).toMatch(
      /unless you choose a cloud model for notes or for tidying up dictation: then the text goes to it, never the audio/,
    );
    expect(text(pl)).toMatch(
      /chyba że wybierzesz model w chmurze do notatek lub do porządkowania dyktowania: wtedy trafia do niego tekst, nigdy dźwięk/,
    );
  });

  it('says that the recording is deleted once the transcript is ready, unless you keep recordings', () => {
    expect(en.features.record.bullets[1]).toMatch(
      /deleted once the transcript is ready, unless you keep recordings/,
    );
    expect(pl.features.record.bullets[1]).toMatch(
      /znika, gdy transkrypt jest gotowy, o ile nie zachowujesz nagrań/,
    );
  });

  it('says that dictation tidying is optional and that saving dictations can be switched off', () => {
    expect(en.features.dictate.text).not.toMatch(/a model on your mac removes/i);
    expect(pl.features.dictate.text).not.toMatch(/model na Twoim Macu usuwa/i);
    expect(en.features.dictate.text).toMatch(/when you turn on tidying up/);
    expect(pl.features.dictate.text).toMatch(/gdy włączysz porządkowanie tekstu/);
    expect(en.features.dictate.text).toMatch(/By default, dictations are saved as notes/);
    expect(pl.features.dictate.text).toMatch(/Domyślnie dyktowania zapisują się jako notatki/);
    expect(en.features.dictate.text).toMatch(/or switch saving off\.$/);
    expect(pl.features.dictate.text).toMatch(/albo wyłączasz zapisywanie\.$/);
  });

  it('shows the recording limit as a limit, not as proof that every step works that long', () => {
    expect(en.stats[0]?.fact).toBe('meeting-length');
    expect(en.stats[0]?.caption).toBe('Then Lintel stops the recording by itself.');
    expect(pl.stats[0]?.caption).toBe('Potem Lintel sam kończy nagranie.');
    expect(JSON.stringify(en.stats)).not.toMatch(/written up/i);
    expect(JSON.stringify(pl.stats)).not.toMatch(/opisane/i);
  });

  it('does not say that the dictionary is sent (neither beta.2 nor main of the app sends it)', () => {
    for (const [name, messages] of Object.entries(catalogs)) {
      expect(JSON.stringify(messages).match(/dictionar|vocabular|słownik/i), name).toBeNull();
    }
  });

  it('keeps the planned FAQ claim on the plugin catalog, not on models', () => {
    const planned = claims.filter((c) => c.key === 'faq.items' && c.status === 'planned');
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

  it('says that a cloud model gets text and never the audio', () => {
    expect(en.privacy.items[1]?.text).toMatch(
      /cloud model[^.]*\. Then text goes to it, never audio/,
    );
    expect(pl.privacy.items[1]?.text).toMatch(
      /model w chmurze[^.]*\. Wtedy trafia do niego tekst, nigdy dźwięk/,
    );
    expect(en.faq.items[0]?.answer).toMatch(/never the audio/);
    expect(pl.faq.items[0]?.answer).toMatch(/nigdy dźwięk/);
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
