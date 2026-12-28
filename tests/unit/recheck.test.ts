import { describe, expect, it, vi } from 'vitest';
import { claims } from '@/content/claims';
import { locales, type Locale } from '@/lib/i18n';
import { checkFreshness, recheckIssues } from '../../scripts/launch-gate.mjs';
import { claimsOfKey, translatedCopy } from '../support/discovery-copy';

/** A sentence that says the audio of a recording is not kept. */
const deletesAudio: Record<Locale, RegExp> = {
  en: /(delet|remov|discard|eras)\w*[^.]*after transcri|\b(audio|recordings?)\b[^.]*\b(delet|remov|discard|eras)\w*|\b(delet|remov|discard|eras)\w*[^.]*\b(audio|recordings?)\b/i,
  pl: /(znika|usu[wnń]|kasuj|skasow)[^.]*po transkrypcji|(nagra|dźwięk)[^.]*(znika|usu[wnń]|kasuj|skasow)|(znika|usu[wnń]|kasuj|skasow)[^.]*(nagra|dźwięk)/i,
};
const release = (tag: string, date: string) => ({
  tag_name: tag,
  draft: false,
  published_at: `${date}T12:00:00Z`,
});
const checked = release('v0.1.0-beta.2', '2026-12-13');

describe('claims that a decided app change will make wrong', () => {
  it.each(locales)('covers every sentence about deleting the audio (%s)', (locale) => {
    const sentences = translatedCopy(locale).filter(({ value }) =>
      deletesAudio[locale].test(value),
    );
    for (const path of [
      'features.record.bullets.1',
      'pages.home.privacy.items.0.text',
      'pages.meeting-notes.details.0.text',
    ])
      expect(sentences.map((sentence) => sentence.path)).toContain(path);
    // A claim covers a key and everything under it; an answer names its claims itself.
    for (const { path, value } of sentences) {
      const under = claims.filter(({ keys }) =>
        keys.some((key) => path === key || path.startsWith(`${key}.`)),
      );
      expect(
        [...under, ...claimsOfKey(claims, path)].some((claim) => claim.recheck),
        `${path}: "${value}" needs a claim with recheck`,
      ).toBe(true);
    }
  });

  it('says nothing while the checked release is the newest', async () => {
    const older = release('v0.1.0-beta.1', '2026-11-23');
    const same = claims.filter(({ recheck }) => recheck?.release === checked.tag_name);
    expect(same.length).toBeGreaterThan(0);
    expect(await recheckIssues([older, checked], same)).toEqual([]);
    expect(
      await recheckIssues([{ ...release('v9.0.0', '2027-01-01'), draft: true }, checked], same),
    ).toEqual([]);
  });

  it('lists the sentences once a newer release is published', async () => {
    const beta3 = release('v0.1.0-beta.3', '2027-01-10');
    expect(await recheckIssues([checked, beta3])).toHaveLength(1);
    const issues = await recheckIssues([checked, beta3, release('v0.1.0-beta.4', '2027-02-10')]);
    expect(issues).toHaveLength(2);
    expect(issues[0]).toContain('checked for v0.1.0-beta.2, changes with LIN-140');
    for (const line of [
      'en features.record.bullets: "Encrypted. Deleted after transcription by default."',
      'pl features.record.bullets: "Zaszyfrowane. Domyślnie znika po transkrypcji."',
      'demos.ui.deleted: "deleted"',
      'en pages.home.privacy.items.0: "Encrypted. Deleted after transcription by default."',
      'pl pages.meeting-notes.details.0.text: "Zaszyfrowane. Domyślnie znika po transkrypcji."',
      'pl pages.compare.matrix.rows.audio: "Usuwa nagranie"',
    ])
      expect(issues[0]).toContain(line);
    // The policy and Docs say when the time limits apply, which a planned app change makes wrong.
    expect(issues[1]).toContain('Review data-time-limits: checked for v0.1.0-beta.3');
    for (const path of ['stays.blocks.12', 'rest.2.blocks.1.items.1'])
      expect(issues[1]).toContain(`pl pages.privacy.${path}`);
  });
});

describe('the freshness check', () => {
  const run = async (pages: () => AsyncGenerator<never[]>) => {
    const errors: string[] = [];
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation((line: string) => void errors.push(line));
    const before = process.exitCode;
    process.exitCode = 0;
    try {
      await checkFreshness({ GITHUB_REPO: 'example/app' } as unknown as NodeJS.ProcessEnv, pages);
      return { code: process.exitCode, errors: errors.join('\n') };
    } finally {
      process.exitCode = before;
      vi.restoreAllMocks();
    }
  };

  it('fails when GitHub does not answer, and when the repository has no release', async () => {
    const down = await run(async function* () {
      throw new Error('GitHub answered 404');
    });
    expect(down.code).toBe(1);
    expect(down.errors).toContain('GitHub answered 404');
    const empty = await run(async function* () {
      yield [];
    });
    expect(empty.code).toBe(1);
    expect(empty.errors).toContain('no release');
  });
});
