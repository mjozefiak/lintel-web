import { describe, expect, it } from 'vitest';
import { exportCopyIssues } from '../support/site-copy';

describe('the name check and the release notes', () => {
  const audit = exportCopyIssues();
  const page = (body: string) =>
    `<!DOCTYPE html><html lang="en"><head></head><body><main>${body}</main></body></html>`;
  const issues = (body: string) => audit(page(body), 'en/download/index.html', 'en');

  it('skips the names in the notes, which are a record of the app', () => {
    expect(issues('<div class="release-body"><p>Deepgram and Fathom.</p></div>')).toEqual([]);
    expect(issues('<div class="release-body" lang="en"><ul><li>Deepgram.</li></ul></div>')).toEqual(
      [],
    );
  });

  it('still checks the text around them', () => {
    const found = issues(
      '<p>Fathom joins.</p><div class="release-body"><p>Deepgram.</p></div><p>Otter too.</p>',
    ).join('\n');
    expect(found).toContain('Fathom');
    expect(found).toContain('Otter');
    expect(found).not.toContain('Deepgram');
  });
});
