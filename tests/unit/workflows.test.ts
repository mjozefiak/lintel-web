import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
const preview = readFileSync('.github/workflows/preview.yml', 'utf8');

/** Every job of a workflow: its id and the block of YAML below its id. */
function workflowJobs(workflow: string): Map<string, string> {
  const start = workflow.indexOf('\njobs:\n');
  if (start === -1) throw new Error('the workflow has no jobs');
  const jobs = new Map<string, string>();
  let current: string | undefined;
  let block: string[] = [];
  for (const line of workflow.slice(start + '\njobs:\n'.length).split('\n')) {
    const id = line.match(/^ {2}([\w-]+):\s*$/);
    if (id) {
      if (current) jobs.set(current, block.join('\n'));
      current = id[1];
      block = [];
    } else if (current) {
      block.push(line);
    }
  }
  if (current) jobs.set(current, block.join('\n'));
  return jobs;
}

describe('ci workflow, the check the main ruleset requires', () => {
  const jobs = workflowJobs(ci);
  const required = 'Lint, test, build, e2e, Lighthouse';
  const findGate = () =>
    [...jobs.entries()].filter(([, block]) => block.split('\n').includes(`    name: ${required}`));

  it('uses the required name for exactly one job', () => {
    const names = [...ci.matchAll(/^ {4}name: (.+)$/gm)].map((match) => match[1]);
    expect(names.filter((name) => name === required)).toHaveLength(1);
    expect(findGate()).toHaveLength(1);
  });

  it('always runs and needs every other job, so a skip cannot pass as green', () => {
    const [gate] = findGate();
    expect(gate).toBeDefined();
    const [id, block] = gate!;
    expect(block.split('\n')).toContain('    if: ${{ always() }}');
    const needs = block.match(/^ {4}needs: \[([^\]]*)\]$/m);
    expect(needs).not.toBeNull();
    const listed = (needs?.[1] ?? '')
      .split(',')
      .map((job) => job.trim())
      .filter(Boolean)
      .sort();
    expect(listed).toEqual([...jobs.keys()].filter((job) => job !== id).sort());
  });

  it('passes toJSON(needs) through env, never into the script', () => {
    const [, block] = findGate()[0]!;
    expect(block).toContain('NEEDS: ${{ toJSON(needs) }}');
    expect(block.match(/^\s+run:.*\$\{\{/m)).toBeNull();
  });
});

describe.each([
  ['deploy', deploy],
  ['preview', preview],
])('%s workflow, shared invariants', (_name, workflow) => {
  it('pins every third-party action to a full commit SHA', () => {
    const uses = [...workflow.matchAll(/^\s*(?:-\s*)?(?:if:.*\n\s*)?uses:\s*(\S+)/gm)].map(
      (m) => m[1],
    );
    expect(uses.length).toBeGreaterThan(0);
    for (const ref of uses) expect(ref).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
  });

  it('keeps the token permissions read-only', () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n/m);
    expect(workflow).not.toMatch(/write/);
  });

  it('never expands a secret inside a run script', () => {
    const lines = workflow.split('\n');
    lines.forEach((line, i) => {
      if (!line.includes('${{ secrets.')) return;
      // Allowed only as an env: value (a `NAME: ${{ secrets.X }}` line), never inline in a command.
      expect(line).toMatch(/^\s+[A-Z_]+:\s*\$\{\{ secrets\.[A-Z_]+( != '')?[^}]*\}\}\s*$/);
      expect(lines[i - 1] ?? '').not.toMatch(/run:\s*[|>]?\s*$/);
    });
  });
});

describe('deploy workflow invariants', () => {
  it('skips cleanly and only deploys with both Cloudflare secrets', () => {
    expect(deploy).toContain(
      "secrets.CLOUDFLARE_API_TOKEN != '' && secrets.CLOUDFLARE_ACCOUNT_ID != ''",
    );
    expect(deploy).toContain('::notice');
    expect(deploy).toMatch(/pages deploy out --project-name lintel-web --branch main/);
  });

  it('keeps the site noindex unless the SITE_LIVE variable is set', () => {
    expect(deploy).toContain('SITE_LIVE: ${{ vars.SITE_LIVE }}');
    expect(deploy).not.toMatch(/SITE_LIVE:\s*['"]?1/);
  });

  it('serialises deploys and listens to the release dispatch', () => {
    expect(deploy).toMatch(
      /group: \$\{\{ github\.ref == 'refs\/heads\/main' && 'deploy' \|\|[^\n]*\n {2}cancel-in-progress: false/,
    );
    expect(deploy).toContain('types: [release-published]');
    expect(deploy).toMatch(/^ {2}workflow_dispatch:/m);
  });

  it('deploys only from main, refuses an empty RELEASE_REPO and never drops a live feed', () => {
    expect(deploy).toContain("if: github.ref == 'refs/heads/main'");
    expect(deploy).toContain('RELEASE_REPO: ${{ vars.RELEASE_REPO }}');
    expect(deploy).toContain('[ -z "$RELEASE_REPO" ]');
    expect(deploy).toContain('::error title=RELEASE_REPO is empty');
    const probe = deploy.indexOf('node scripts/check-feed.mjs');
    expect(probe).toBeGreaterThan(deploy.indexOf('name: Build'));
    expect(probe).toBeLessThan(deploy.indexOf('wrangler@'));
    expect(deploy).toMatch(/allow_feed_removal:\n[\s\S]*?type: boolean\n\s+default: false/);
    expect(deploy).toContain('ALLOW_FEED_REMOVAL: ${{ inputs.allow_feed_removal }}');
  });

  it('builds with RELEASE_STRICT and keeps off-main manual runs out of the deploy group', () => {
    expect(deploy).toMatch(/NOTARIZED: .*\n(.*\n)?\s+RELEASE_STRICT: '1'/);
    expect(deploy).toContain(
      "group: ${{ github.ref == 'refs/heads/main' && 'deploy' || format('deploy-skip-{0}', github.run_id) }}",
    );
  });
});

describe('preview workflow invariants', () => {
  it('runs on pull_request only, never pull_request_target', () => {
    expect(preview).toMatch(/^on:\n {2}pull_request:\n\n/m);
    expect(preview).not.toContain('pull_request_target');
  });

  it('skips pull requests from forks', () => {
    expect(preview).toMatch(
      /^ {4}if: github\.event\.pull_request\.head\.repo\.full_name == github\.repository &&/m,
    );
  });

  it('never receives SITE_LIVE, so a preview stays noindex', () => {
    expect(preview).not.toContain('SITE_LIVE');
  });

  it('reads releases from the repository in RELEASE_REPO, as production does', () => {
    expect(preview).toContain('GITHUB_REPO: ${{ vars.RELEASE_REPO }}');
  });

  it('never uploads to main, the production branch', () => {
    expect(preview).toContain("&& github.head_ref != 'main'");
    expect(preview).toContain('[ "$BRANCH" = "main" ]');
    const deploys = preview.split('\n').filter((line) => line.includes('pages deploy'));
    expect(deploys).toHaveLength(1);
    expect(deploys[0]).toContain('pages deploy out --project-name lintel-web --branch="$BRANCH"');
  });

  it('passes the branch name through env, never into a script', () => {
    const expansions = preview.split('\n').filter((line) => /\$\{\{[^}]*head_ref/.test(line));
    expect(expansions.map((line) => line.trim())).toEqual(['BRANCH: ${{ github.head_ref }}']);
  });
});
