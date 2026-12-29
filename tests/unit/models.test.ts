import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Models, modelProducts, pickOf } from '@/components/demos/models';
import { catalog } from '@/content/catalog';
import { answersFor } from '@/content/copy';
import { models as en } from '@/content/en/models';
import { getFact } from '@/content/facts';
import { models as pl } from '@/content/pl/models';
import { locales } from '@/lib/i18n';

const copy = { en, pl };
const served = (locale: 'en' | 'pl') => renderToStaticMarkup(createElement(Models, { locale }));
const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : Object.values(value as Record<string, unknown>).flatMap(strings);

describe('the model picker', () => {
  // A model without a sentence of its own would be left with an empty line: nothing says that the
  // transcript of a cloud model stays here.
  it.each(locales)('says who gets the transcript for every model of an account (%s)', (locale) => {
    const to: Readonly<Record<string, string>> = copy[locale].demo.where.to;
    expect(Object.keys(to)).toEqual(
      modelProducts
        .filter((product) => product.group === 'acc' && product.route === 'native')
        .map(({ id }) => id),
    );
    expect(new Set(Object.values(to)).size).toBe(Object.keys(to).length);
  });

  // A choice without its selector would show an empty line in the window: the styles drive the picture.
  it('has a style rule that shows the texts of each choice', () => {
    const css = readFileSync('styles/demo-models.css', 'utf8');
    for (const product of modelProducts) {
      const pick = pickOf(product)!;
      if (pick === 'writer-llama-cpp') continue;
      expect(css, pick).toContain(`input[data-pick='${pick}']:checked`);
    }
  });

  it.each(locales)('says about a model what the catalogue says (%s)', (locale) => {
    const about = Object.entries(copy[locale].demo.about);
    expect(about.length).toBeGreaterThan(0);
    for (const [id, text] of about)
      expect(catalog.find((product) => product.id === id)?.description?.[locale], id).toBe(text);
  });

  it('shows the model itself, your endpoint for a provider reached through it, and nothing for a coming one', () => {
    // As it will be once a release has every route.
    const picks = Object.fromEntries(
      modelProducts.map((product) => [product.id, pickOf({ ...product, notInRelease: undefined })]),
    );
    expect(picks['writer-llama-cpp']).toBe('writer-llama-cpp');
    expect(picks['writer-claude']).toBe('writer-claude');
    expect(picks['writer-chatgpt']).toBe('writer-chatgpt');
    expect(picks['writer-endpoint']).toBe('endpoint');
    const planned = { ...modelProducts[0]!, route: 'coming' as const };
    expect(pickOf(planned)).toBeNull();
  });

  it('lets every name of the page be chosen', () => {
    expect(modelProducts.filter((product) => !pickOf(product))).toEqual([]);
  });

  it.each(locales)('marks each choice that the released app does not have (%s)', (locale) => {
    const radios = [...served(locale).matchAll(/<input type="radio"[^>]*>/g)].map(([tag]) => tag);
    const released = radios.filter((tag) => !tag.includes('data-planned'));
    expect(released.map((tag) => /value="([^"]+)"/.exec(tag)![1])).toEqual([
      'writer-llama-cpp',
      'writer-claude',
    ]);
  });

  it.each(locales)('is served in its final state: the built-in model, chosen (%s)', (locale) => {
    const html = served(locale);
    const radios = [...html.matchAll(/<input type="radio"[^>]*>/g)].map(([tag]) => tag);
    expect(radios).toHaveLength(modelProducts.filter((product) => pickOf(product)).length);
    expect(radios.filter((tag) => /\schecked=""/.test(tag))).toEqual([
      expect.stringContaining('value="writer-llama-cpp"'),
    ]);
    expect(html).toContain('data-phase="done"');
    expect(html).toContain('<fieldset');
    expect(html).not.toMatch(/\sstyle\s*=/);
    expect(html).toContain(`<div data-shows="writer-llama-cpp">${copy[locale].demo.builtin}</div>`);
    // The app names its own model differently in the two rows, so each has its own text.
    expect(html.split('data-row="tidy"')[1]).toContain(
      `<span>${copy[locale].demo.tidyBuiltin}</span>`,
    );
  });

  // The app finds follow-ups with a model on this Mac only with 48 GB (fact `local-follow-up-memory`), and
  // the settings picture shows the built-in model. So the page either says nothing about follow-ups or
  // says how much memory they need.
  it.each(locales)('promises no follow-ups without the memory they need (%s)', (locale) => {
    const page = copy[locale];
    const text = [...strings(page), ...strings(answersFor(locale, page.faq))].join(' ');
    const { value, unit } = getFact('local-follow-up-memory');
    // The line under the picker takes the number from the fact, as the template fills it in.
    const filled = text.replace('{memory}', `${value} ${unit}`);
    if (/follow-up|dalsz\p{L}* krok|akcj\p{L}* po spotkaniu/iu.test(text))
      expect(filled).toContain(`${value} ${unit}`);
    for (const [, memory] of filled.matchAll(/(\d+)\s*GB/g)) expect(memory).toBe(value);
  });
});
