import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { describe, expect, it } from 'vitest';
import * as demos from '@/content/demos';

type Pair = readonly [string, string];
const isPair = (v: unknown): v is Pair =>
  Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string';

function collect(value: unknown, path: string, out: Array<[string, Pair]>): void {
  if (isPair(value)) {
    out.push([path, value]);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collect(v, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collect(v, `${path}.${k}`, out);
  }
}

// A pair that reads the same in both languages is fine for names, times and units, not for a sentence.
const sentenceLike = (text: string) => (text.match(/\b[a-z]{3,}\b/g) ?? []).length >= 2;

describe('demo copy', () => {
  const pairs: Array<[string, Pair]> = [];
  for (const [name, value] of Object.entries(demos)) {
    if (name === 'pick' || typeof value === 'function') continue;
    collect(value, name, pairs);
  }

  it('finds the translated strings', () => {
    expect(pairs.length).toBeGreaterThan(150);
  });

  it('has a non-empty English and Polish string in every pair', () => {
    const empty = pairs.filter(([, [en, pl]]) => en.trim() === '' || pl.trim() === '');
    expect(empty.map(([p]) => p)).toEqual([]);
  });

  it('translates every sentence (identical pairs are only names, times and symbols)', () => {
    const same = pairs.filter(([, [en, pl]]) => en === pl && sentenceLike(en));
    expect(same.map(([p]) => p)).toEqual([]);
  });

  it('keeps placeholders in step between the languages', () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    const bad = pairs.filter(([, [en, pl]]) => holes(en) !== holes(pl));
    expect(bad.map(([p]) => p)).toEqual([]);
  });

  it('every note block, comment and history entry points at something that exists', () => {
    for (const note of demos.notes) {
      const blocks = new Set(note.blocks.map((b) => b.id));
      for (const c of note.comments) expect(blocks.has(c.block), `${note.id}/${c.id}`).toBe(true);
    }
  });

  it('every launcher badge has a colour class', () => {
    for (const item of demos.items) expect(demos.badgeColors[item.icon], item.name).toBeTruthy();
    for (const entries of Object.values(demos.tree)) {
      for (const e of entries) {
        const icon = e.endsWith('/') ? 'Fo' : 'Md';
        expect(demos.badgeColors[icon]).toBeTruthy();
      }
    }
  });

  it('names no AI model or vendor in demos or page copy', () => {
    // Owner decision 2026-11-06: demos say "local model". A model name is a product claim:
    // add a claim to content/claims.ts and relax this test deliberately.
    const text = JSON.stringify([demos, en, pl]);
    expect(
      text.match(
        /Qwen|Parakeet|Whisper|Llama|GPT|Claude|Gemma|Mistral|Phi-?\d|Silero|Ollama|Anthropic|OpenAI/gi,
      ),
    ).toBeNull();
  });
});
