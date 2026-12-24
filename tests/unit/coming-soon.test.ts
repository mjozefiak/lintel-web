import { createElement as h, type ComponentType } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { catalog, CHECKED_RELEASE, catalogName } from '@/content/catalog';
import { allowedInDiscovery, claims, type Claim } from '@/content/claims';
import { answerBlocks } from '@/content/copy';
import { direct, menu } from '@/content/nav';
import { pages } from '@/content/pages';
import { locales, type Locale } from '@/lib/i18n';
import { translatedCopy } from '../support/discovery-copy';
import { testProof, verification } from './evidence-fixture';

vi.mock('@/scripts/lib/claim-evidence.mjs', () => ({ getClaimEvidence: async () => ({}) }));
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

afterEach(() => {
  vi.doUnmock('@/content/claims');
  vi.doUnmock('@/content/catalog');
  vi.resetModules();
});

/** What the released app has, read from its tag (the list is in the report of this step). */
const RELEASED = [
  'writer-llama-cpp',
  'writer-claude',
  'capture-zoom',
  'capture-google-meet',
  'capture-microsoft-teams',
];
const pending = claims.filter((claim) => claim.notInRelease);
const word = { en: /coming soon/i, pl: /wkrótce/i } as const;

// ---------- the pages of a v7 build, as trees ----------

type Node = { tag: string; attrs: Record<string, string>; children: (Node | string)[] };
const VOID = new Set(['br', 'img', 'input', 'link', 'meta', 'hr', 'source']);
const entities: Record<string, string> = { amp: '&', quot: '"', lt: '<', gt: '>', '#x27': "'" };
const decode = (text: string) =>
  text.replace(/&(amp|quot|lt|gt|#x27);/g, (_, name: string) => entities[name]!);

function parse(html: string): Node {
  const root: Node = { tag: '#root', attrs: {}, children: [] };
  const open = [root];
  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  for (const [token, close, tag, rest, text] of clean.matchAll(
    /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g,
  )) {
    if (text !== undefined) open.at(-1)!.children.push(decode(text));
    else if (close) open.pop();
    else {
      const attrs = Object.fromEntries(
        [...rest!.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [
          name!,
          decode(value ?? ''),
        ]),
      );
      const node: Node = { tag: tag!, attrs, children: [] };
      open.at(-1)!.children.push(node);
      if (!VOID.has(tag!) && !token.endsWith('/>')) open.push(node);
    }
  }
  return root;
}

const has = (node: Node, name: string) => (node.attrs.class ?? '').split(' ').includes(name);
const all = (node: Node): Node[] => [
  node,
  ...node.children.flatMap((child) => (typeof child === 'string' ? [] : all(child))),
];
const textOf = (node: Node): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
/** Every text with the elements around it, the nearest first. */
function texts(node: Node, around: Node[] = []): { value: string; around: Node[] }[] {
  const inside = [node, ...around];
  return node.children.flatMap((child) =>
    typeof child === 'string' ? [{ value: child.trim(), around: inside }] : texts(child, inside),
  );
}

/**
 * The strip of names belongs to the title above it, so its sign is the one of that title: the last
 * heading before the strip.
 */
function titleAbove(tree: Node, around: Node[]): Node | undefined {
  const strip = around.find((node) => has(node, 'int-strip'));
  if (!strip) return;
  const order = all(tree);
  return order
    .slice(0, order.indexOf(strip))
    .filter((node) => has(node, 'section-head'))
    .at(-1);
}

/**
 * The part of a page that a visitor reads at once, where the sign has to stand: a card, a step, a row of
 * the FAQ, a state of the pill, an entry of the menu, a group of models, the settings picture beside them,
 * or the section.
 */
function unit(around: Node[]): Node {
  return (
    // The sign of the hero is on the window, for everything that the window draws; that of a group of
    // names is beside its heading, for every card of the group.
    around.find((node) => has(node, 'hero-story') || has(node, 'int-group')) ??
    around.find(
      (node) =>
        ['li', 'details', 'section'].includes(node.tag) ||
        // The settings picture stands apart from the groups: a sign beside one of them says nothing about
        // a sentence in the window.
        ['pill-state', 'models-group', 'models-win', 'foot-brand', 'mi', 'section-head'].some(
          (name) => has(node, name),
        ),
    ) ??
    around.at(-1)!
  );
}
/**
 * The sign by the title of a section speaks for its steps only while no release has any of them: every
 * step's own sentence is then a text of a claim that no release has. One released step ends that.
 */
function titleOfUnreleasedSteps(around: Node[], unreleased: readonly string[]): Node | undefined {
  const section = around.find((node) => node.tag === 'section');
  if (!section || !around.some((node) => has(node, 'step'))) return;
  const sentences = all(section)
    .filter((node) => has(node, 'step'))
    .flatMap((step) => all(step).filter((node) => node.tag === 'p'));
  if (!sentences.every((node) => unreleased.some((copy) => shows(copy, textOf(node).trim()))))
    return;
  return all(section).find((node) => has(node, 'section-head'));
}
const planned = (node: Node) => all(node).some((child) => child.attrs['data-route'] === 'coming');
const signs = (node: Node) => all(node).filter((child) => child.attrs['data-soon']);
const signed = (node: Node, claim: string) =>
  signs(node).some((sign) => sign.attrs['data-soon']!.split(' ').includes(claim));

const PAGES = {
  en: {
    home: () => import('@/templates/home').then((m) => m.homeRoute('en')),
    'meeting-actions': () => import('@/app/en/meeting-actions/page'),
    'meeting-notes': () => import('@/app/en/meeting-notes/page'),
    dictation: () => import('@/app/en/dictation/page'),
    launcher: () => import('@/app/en/launcher/page'),
    models: () => import('@/app/en/models/page'),
    integrations: () => import('@/app/en/integrations/page'),
    about: () => import('@/app/en/about/page'),
    download: () => import('@/app/en/download/page'),
    changelog: () => import('@/app/en/changelog/page'),
    docs: () => import('@/app/en/docs/page'),
    faq: () => import('@/app/en/faq/page'),
    legal: () => import('@/templates/legal').then((m) => m.legalRoute('en')),
  },
  pl: {
    home: () => import('@/templates/home').then((m) => m.homeRoute('pl')),
    'meeting-actions': () => import('@/app/pl/akcje-po-spotkaniu/page'),
    'meeting-notes': () => import('@/app/pl/notatki-ze-spotkan/page'),
    dictation: () => import('@/app/pl/dyktowanie/page'),
    launcher: () => import('@/app/pl/launcher/page'),
    models: () => import('@/app/pl/modele/page'),
    integrations: () => import('@/app/pl/integracje/page'),
    about: () => import('@/app/pl/o-lintelu/page'),
    download: () => import('@/app/pl/pobierz/page'),
    changelog: () => import('@/app/pl/lista-zmian/page'),
    docs: () => import('@/app/pl/dokumentacja/page'),
    faq: () => import('@/app/pl/pytania/page'),
    legal: () => import('@/templates/legal').then((m) => m.legalRoute('pl')),
  },
};

async function render(component: ComponentType): Promise<string> {
  const stream = await renderToReadableStream(h(component));
  await stream.allReady;
  return new Response(stream).text();
}

async function trees(locale: Locale): Promise<Record<string, Node>> {
  const out: Record<string, Node> = {};
  for (const [name, load] of Object.entries(PAGES[locale])) {
    const page = (await load()) as { default?: ComponentType; Page?: ComponentType };
    out[name] = parse(await render(page.default ?? page.Page!));
  }
  // The hub and the comparisons share one route, so their pages come from the registry.
  const hub = await import('@/templates/vs-hub');
  out.vs = parse(await render(hub.vsHubRoute(locale).Page as ComponentType));
  const { Page } = (await import('@/templates/vs')).vsRoute(locale);
  const { vsCopy } = await import('@/content/copy');
  for (const id of Object.keys(vsCopy[locale])) {
    const leaf = pages
      .find((page) => page.id === id)!
      .path[locale].split('/')
      .at(-1)!;
    out[id] = parse(await render(() => h(Page, { params: Promise.resolve({ leaf }) } as never)));
  }
  return out;
}

/** The header and the footer with every page published, which the pages above do not show yet. */
const shell = async (locale: Locale) =>
  parse(
    (await render(() =>
      h(Header, {
        locale,
        page: 'home',
        download: { href: '/x.dmg' },
        groups: menu,
        direct,
      }),
    )) + (await render(() => h(Footer, { locale, page: 'home' }))),
  );

/** Whether the page shows this text of the copy; a number may be filled in for its `{name}`. */
const shows = (copy: string, value: string) =>
  copy.includes('{')
    ? new RegExp(
        `^${copy
          .split(/\{\w+\}/)
          .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('.+')}$`,
      ).test(value)
    : copy === value;

/** The texts that the claim covers, as the copy has them; an answer of the FAQ names its claims itself. */
function covered(locale: Locale, { id, keys }: Claim): string[] {
  return [
    ...translatedCopy(locale)
      .filter(({ path }) => keys.some((key) => path === key || path.startsWith(`${key}.`)))
      .map(({ value }) => value),
    ...Object.values(answerBlocks[locale])
      .flat()
      .filter(({ claims }) => claims.includes(id))
      .map(({ answer }) => answer),
  ];
}

/** A link to a page carries its name only, and promises nothing. A menu entry has a description. */
const bareLink = (around: Node[]) => around.some((node) => node.tag === 'a' && !has(node, 'mi'));

describe('what the released app does not have', () => {
  it('is marked in the data with the release that was looked at', () => {
    expect(pending.length).toBeGreaterThan(0);
    for (const claim of pending) expect(claim.notInRelease, claim.id).toBe(CHECKED_RELEASE);
  });

  it('covers every name of the catalogue but the released and the planned ones', () => {
    for (const product of catalog)
      expect(Boolean(product.notInRelease), product.name).toBe(
        !RELEASED.includes(product.id) && product.route !== 'coming',
      );
  });

  it('keeps the claims of two sentences that would pass with their other claim alone', () => {
    const keysOf = (id: string) => claims.find((claim) => claim.id === id)!.keys;
    expect(keysOf('files-full-disk-access')).toContain('pages.download.accessLater');
    expect(keysOf('local-follow-up-memory')).toContain('pages.home.how.steps.2');
  });

  it('is marked in the menu of phones too, which has names only', async () => {
    for (const locale of locales) {
      const marked = all(await shell(locale))
        .filter((node) => node.tag === 'a' && has(node, 'mnav-link'))
        .filter((node) => all(node).some((child) => has(child, 'soon')))
        .map((node) => textOf(node));
      const sign = { en: 'Coming soon', pl: 'Wkrótce' }[locale];
      const names = {
        en: ['Meeting actions', 'Integrations'],
        pl: ['Akcje po spotkaniu', 'Integracje'],
      };
      expect(marked).toEqual(names[locale].map((name) => `${name}${sign}`));
    }
  });

  it('is never called shipped, and never reaches search engines or assistants', async () => {
    for (const claim of pending) {
      expect(claim.status, claim.id).not.toBe('shipped');
      const proven = { ...claim, status: 'shipped' as const, verifiedIn: testProof };
      expect(allowedInDiscovery(proven, verification), claim.id).toBe(false);
    }
    // The pages of a v7 build are published only there.
    vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', 'v7');
    vi.resetModules();
    const { llmsText } = await import('@/lib/crawl');
    const manifest = llmsText('https://lintelapp.com', verification);
    vi.unstubAllEnvs();
    expect(manifest).toContain('/en/meeting-notes/');
    expect(manifest).not.toContain('/en/meeting-actions/');
    expect(manifest).not.toContain('/pl/akcje-po-spotkaniu/');
    for (const product of catalog.filter((entry) => entry.notInRelease))
      expect(manifest, product.name).not.toContain(`- ${product.name}\n`);
  });
});

describe.each(locales)('the sign in %s', (locale) => {
  it('stands by every text of a claim that no release has', async () => {
    const pages = { ...(await trees(locale)), shell: await shell(locale) };
    const missing: string[] = [];
    const found = new Set<string>();
    const unreleased = pending.flatMap((claim) => covered(locale, claim));
    for (const claim of pending) {
      const wanted = new Set(covered(locale, claim));
      // A page shows the name of a product from the catalogue, which may have a Polish form.
      const product = catalog.find(({ id }) => id === claim.catalogId);
      if (product) wanted.add(catalogName(product, locale));
      for (const [page, tree] of Object.entries(pages)) {
        for (const { value, around } of texts(tree)) {
          if (![...wanted].some((copy) => shows(copy, value)) || bareLink(around)) continue;
          found.add(claim.id);
          // A name of the catalogue may have the badge "coming" right beside it instead.
          if (claim.catalogId && planned(around[0]!)) continue;
          const title = titleOfUnreleasedSteps(around, unreleased);
          if (
            !signed(titleAbove(tree, around) ?? unit(around), claim.id) &&
            !(title && signed(title, claim.id))
          )
            missing.push(`${page}: ${claim.id}: "${value}"`);
        }
      }
    }
    expect(missing).toEqual([]);
    // Not an empty check: every such claim has a text on these pages.
    expect(pending.filter(({ id }) => !found.has(id)).map(({ id }) => id)).toEqual([]);
  });

  it('stands by each group of names that the release does not have', async () => {
    const { integrations } = await trees(locale);
    const groups = all(integrations!).filter((node) => has(node, 'int-group'));
    expect(groups.map((group) => [group.attrs['data-group'], signs(group).length])).toEqual([
      ['calls', 0],
      ['cards', 1],
      ['automations', 1],
      ['also', 1],
    ]);
  });

  it('stands once, by the title, over steps that no release has', async () => {
    const { integrations } = await trees(locale);
    const how = all(integrations!).find((node) => node.attrs['data-section'] === 'how')!;
    expect(signs(how)).toHaveLength(1);
    const title = all(how).find((node) => has(node, 'section-head'))!;
    expect(signs(title)).toHaveLength(1);
  });

  // The window holds one sentence for each choice and shows one at a time, so each needs its own sign.
  it('stands by each sentence of the settings picture that is about something unreleased', async () => {
    const { models } = await trees(locale);
    const where = all(models!).find((node) => has(node, 'models-where'))!;
    const blocks = all(where).filter((node) => node.attrs['data-shows']);
    expect(
      Object.fromEntries(
        blocks.map((block) => [
          block.attrs['data-shows'],
          signs(block).flatMap((sign) => sign.attrs['data-soon']!.split(' ')),
        ]),
      ),
    ).toEqual({
      'writer-llama-cpp': [],
      'writer-ollama': ['writer-ollama'],
      'writer-lm-studio': ['writer-lm-studio'],
      // Released, through the signed-in program: its sentence names no API key.
      'writer-claude': [],
      'writer-chatgpt': ['writer-chatgpt', 'writer-api-key'],
      'writer-gemini': ['writer-gemini', 'writer-api-key'],
      'writer-groq': ['writer-groq', 'writer-api-key'],
      'writer-openrouter': ['writer-openrouter', 'writer-api-key'],
      'writer-mistral': ['writer-mistral', 'writer-api-key'],
      'writer-grok': ['writer-grok', 'writer-api-key'],
      endpoint: ['writer-endpoint', 'writer-own-endpoint'],
    });
  });

  it('stands on the home page where the brief wants it', async () => {
    const { home, ...pages } = await trees(locale);
    const sections = (name: string) =>
      all(home!).find((node) => node.attrs['data-section'] === name)!;
    const steps = all(home!).filter((node) => has(node, 'step'));
    expect(steps.map((step) => signs(step).length)).toEqual([0, 0, 1, 1]);
    for (const step of steps.slice(2)) expect(textOf(signs(step)[0]!)).toMatch(word[locale]);
    // Over the heading, which speaks of the follow-ups (owner decision of 2026-12-23).
    const top = all(sections('top')).find((node) => has(node, 'section-head'))!;
    expect(signed(top, 'actions-prepare')).toBe(true);
    // On the window of the hero, outside the part that the script replays.
    const story = all(home!).find((node) => has(node, 'hero-story'))!;
    expect(
      story.children.some((child) => typeof child !== 'string' && child.attrs['data-soon']),
    ).toBe(true);
    expect(signs(sections('privacy')).length).toBeGreaterThan(0);
    const section = sections('integrations');
    const title = all(section).find((node) => has(node, 'section-head'))!;
    expect(signed(title, 'actions-prepare')).toBe(true);
    const pill = all(home!).filter((node) => has(node, 'pill-state'));
    expect(pill.map((state) => signs(state).length)).toEqual([0, 0, 0, 1]);
    const head = all(pages['meeting-actions']!).find((node) => has(node, 'section-head'))!;
    expect(signed(head, 'actions-prepare')).toBe(true);
    const otherHead = all(pages['meeting-notes']!).find((node) => has(node, 'section-head'))!;
    expect(signs(otherHead)).toEqual([]);
  });

  it('stands in the menu and under the logo of the footer', async () => {
    const tree = await shell(locale);
    const entries = all(tree).filter((node) => has(node, 'mi'));
    const of = (path: string) => entries.filter((node) => node.attrs.href === path);
    const address = locale === 'en' ? '/en/meeting-actions/' : '/pl/akcje-po-spotkaniu/';
    expect(of(address).length).toBeGreaterThan(0);
    for (const entry of of(address)) expect(signed(entry, 'actions-prepare')).toBe(true);
    const models = of(locale === 'en' ? '/en/models/' : '/pl/modele/');
    expect(models.length).toBeGreaterThan(0);
    for (const entry of models) expect(signed(entry, 'writer-own-endpoint')).toBe(true);
    const brand = all(tree).find((node) => has(node, 'foot-brand'))!;
    expect(signed(brand, 'actions-prepare')).toBe(true);
  });

  it('or a planned badge stands by every name that the release does not have', async () => {
    const pages = await trees(locale);
    const names = catalog
      .filter((product) => product.notInRelease)
      .map((product) => catalogName(product, locale));
    const missing: string[] = [];
    for (const [page, tree] of Object.entries(pages)) {
      const main = all(tree).find((node) => node.tag === 'main')!;
      for (const { value, around } of texts(main)) {
        const name = names.find((candidate) =>
          new RegExp(`(?<![\\p{L}\\p{N}])${candidate}(?![\\p{L}\\p{N}])`, 'u').test(value),
        );
        if (!name || bareLink(around)) continue;
        // The legal page shows the text of the old page, which names the release host and the repository:
        // the reason that the catalogue records for them (`shownOnPage`) holds there.
        const recorded = catalog.find((product) => product.name === 'GitHub')!.shownOnPage;
        if (page === 'legal' && name === 'GitHub' && recorded) continue;
        const part = titleAbove(tree, around) ?? unit(around);
        if (!signs(part).length && !planned(part)) missing.push(`${page}: ${name}: "${value}"`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('goes with the mark: without it in the data there is no sign anywhere', async () => {
    vi.resetModules();
    vi.doMock('@/content/catalog', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/content/catalog')>();
      const released = actual.catalog.map((entry) => ({ ...entry, notInRelease: undefined }));
      return {
        ...actual,
        catalog: released,
        catalogClaim: (entry: (typeof released)[number]) => actual.catalogClaim(entry, released),
      };
    });
    vi.doMock('@/content/claims', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/content/claims')>();
      const claims = actual.claims.map((claim) => ({ ...claim, notInRelease: undefined }));
      return { ...actual, claims };
    });
    const { Footer: Bare } = await import('@/components/shell/Footer');
    const pages = await trees(locale);
    const footer = parse(await render(() => h(Bare, { locale, page: 'home' })));
    for (const [page, tree] of Object.entries({ ...pages, footer })) {
      expect(signs(tree), page).toEqual([]);
      expect(textOf(tree), page).not.toMatch(word[locale]);
    }
  });
});
