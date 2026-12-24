import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { siteEvidenceProjects } from '@/scripts/lib/site-evidence.mjs';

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

  // The way back to the old look is a build without the design flag (lib/design.ts), and one job tests
  // exactly that build. Every job that tests the look of production sets the flag, and pins the look it expects.
  it('tests the build without the design flag in a job the gate needs', () => {
    const legacy = job(ci, 'legacy');
    expect(legacy).not.toContain('NEXT_PUBLIC_SITE_DESIGN');
    expect(legacy).toContain('\n    env:\n      E2E_DESIGN: legacy\n');
    expect(legacy).toContain('- run: pnpm test\n');
    expect(legacy).toContain('- run: pnpm build\n');
    expect(legacy).toContain('- run: pnpm test:e2e\n');
    const [, block] = findGate()[0]!;
    expect(block.match(/^ {4}needs: \[([^\]]*)\]$/m)?.[1]).toContain('legacy');
  });

  it('builds the redesign with the flag and pins the look in the other jobs', () => {
    for (const id of ['verify', 'e2e', 'engines'])
      expect(job(ci, id), id).toContain(
        '\n    env:\n      NEXT_PUBLIC_SITE_DESIGN: v7\n      E2E_DESIGN: v7\n',
      );
    expect(job(ci, 'lighthouse')).toContain('\n    env:\n      NEXT_PUBLIC_SITE_DESIGN: v7\n');
    expect(ci.match(/NEXT_PUBLIC_SITE_DESIGN: v7/g)).toHaveLength(4);
  });

  it('passes toJSON(needs) through env, never into the script', () => {
    const [, block] = findGate()[0]!;
    expect(block).toContain('NEEDS: ${{ toJSON(needs) }}');
    expect(block.match(/^\s+run:.*\$\{\{/m)).toBeNull();
  });
});

/** The full step with this `name:`, including properties above the name. */
function step(workflow: string, name: string): string {
  const named = workflow.indexOf(`name: ${name}\n`);
  expect(named, `step ${name}`).toBeGreaterThan(-1);
  const from = workflow.lastIndexOf('\n      - ', named);
  const to = workflow.indexOf('\n      - ', named);
  return workflow.slice(from, to === -1 ? undefined : to);
}

/** The job with this id, from its key to the next job or the end of the file. */
function job(workflow: string, id: string): string {
  const [, jobs = ''] = workflow.split('\njobs:\n');
  const block = jobs.split(/^(?=  [\w-]+:$)/m).find((part) => part.startsWith(`  ${id}:\n`));
  expect(block, `job ${id}`).toBeDefined();
  return block ?? '';
}

/** The text of every `run:` script: its own line and each deeper indented line after it. */
function scripts(workflow: string): string[] {
  const lines = workflow.split('\n');
  return lines.flatMap((line, i) => {
    const [, key, inline] = line.match(/^(\s*(?:- )?)run:(.*)$/) ?? [];
    if (key === undefined) return [];
    const rest = lines.slice(i + 1);
    const end = rest.findIndex((next) => next.trim() && next.search(/\S/) <= key.length);
    return [[inline, ...rest.slice(0, end === -1 ? undefined : end)].join('\n')];
  });
}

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
    expect(workflow).not.toMatch(/\bwrite\b/);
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

  // Production has the new look since 2026-12-24. The variable SITE_DESIGN is the way back, for every step of
  // the job, so the gate tests the look that is deployed.
  it('builds the new look unless the SITE_DESIGN variable asks for the old one', () => {
    const [head] = job(deploy, 'deploy').split('\n    steps:\n');
    expect(head!.split('\n')).toContain(
      "      NEXT_PUBLIC_SITE_DESIGN: ${{ vars.SITE_DESIGN || 'v7' }}",
    );
    expect(deploy.match(/NEXT_PUBLIC_SITE_DESIGN:/g)).toHaveLength(1);
    expect(deploy).not.toContain('E2E_DESIGN');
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

describe('launch and freshness workflows', () => {
  it('checks launch in deploy after the site evidence tests and before the build', () => {
    const guard = step(deploy, 'Check launch readiness');
    expect(guard.split('\n')).toContain(
      "      - if: env.CF_TOKEN_PRESENT == 'true' && vars.SITE_LIVE == '1'",
    );
    expect(guard.split('\n')).toContain('          GITHUB_TOKEN: ${{ github.token }}');
    expect(guard).toContain('run: node scripts/launch-gate.mjs');
    expect(guard).toContain('SITE_LIVE: ${{ vars.SITE_LIVE }}');
    expect(guard).toContain('GITHUB_REPO: ${{ vars.RELEASE_REPO }}');
    const evidence = step(deploy, 'Site evidence tests');
    expect(evidence.split('\n')).toContain(
      "      - if: env.CF_TOKEN_PRESENT == 'true' && vars.SITE_LIVE == '1'",
    );
    expect(evidence).toContain('pnpm exec playwright install --with-deps chromium');
    expect(evidence).toContain('pnpm build');
    expect(evidence).toContain('node scripts/site-evidence-grep.mjs');
    expect(evidence).toContain('pnpm exec playwright test --grep "$pattern"');
    expect(evidence).not.toContain('--project');
    expect(evidence).toContain('SITE_LIVE: ${{ vars.SITE_LIVE }}');
    expect(evidence).toContain("RELEASE_STRICT: '1'");
    const buildIndex = deploy.indexOf('name: Build\n');
    expect(deploy.indexOf(evidence)).toBeLessThan(deploy.indexOf(guard));
    expect(deploy.indexOf(guard)).toBeLessThan(buildIndex);
    expect(deploy).toMatch(/NOTARIZED: .*\n(.*\n)?\s+RELEASE_STRICT: '1'/);
    expect(guard).not.toMatch(/^ +(?:- +)?continue-on-error\s*:/m);
    expect(buildIndex).toBeLessThan(deploy.indexOf('wrangler@'));
  });

  it('checks launch in CI once, in the job that has just run the cited tests in both projects', () => {
    const verify = job(ci, 'verify');
    const guard = step(ci, 'Check launch readiness');
    expect(guard.split('\n')).toContain("      - if: vars.SITE_LIVE == '1'");
    expect(guard.split('\n')).toContain('          GITHUB_TOKEN: ${{ github.token }}');
    expect(guard).toContain('run: node scripts/launch-gate.mjs');
    expect(guard).toContain('SITE_LIVE: ${{ vars.SITE_LIVE }}');
    expect(guard).toContain('GITHUB_REPO: ${{ vars.RELEASE_REPO }}');
    expect(guard).not.toMatch(/^ +(?:- +)?continue-on-error\s*:/m);
    expect(ci.match(/run: node scripts\/launch-gate\.mjs/g)).toHaveLength(1);
    const evidence = step(ci, 'Site evidence tests');
    expect(evidence.split('\n')).toContain("      - if: vars.SITE_LIVE == '1'");
    expect(evidence).toContain('pnpm exec playwright install --with-deps chromium');
    expect(evidence).toContain('node scripts/site-evidence-grep.mjs');
    expect(evidence).toContain('pnpm exec playwright test --grep "$pattern"');
    // The gate wants both projects in the one report, so this run is neither narrowed nor cut into parts.
    expect(evidence).not.toMatch(/--project|--shard/);
    expect(evidence).not.toMatch(/^ +(?:- +)?continue-on-error\s*:/m);
    // `indexOf` is -1 when the step is in another job, so each has to be found in `verify` first.
    const order = ['- run: pnpm build\n', evidence, guard].map((part) => verify.indexOf(part));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  /** The values of a list in the matrix of a job. */
  const listed = (block: string, key: string) =>
    (block.match(new RegExp(`^ {8}${key}: \\[([^\\]]*)\\]$`, 'm'))?.[1] ?? '').split(', ');

  // `--shard=n/total` with a part missing would leave its tests out, and the run would still be green.
  it.each(['e2e', 'engines'])('runs every part of every project in `%s` exactly once', (id) => {
    const block = job(ci, id);
    const shards = listed(block, 'shard');
    expect(shards.length).toBeGreaterThan(1);
    expect(shards).toEqual(shards.map((_, i) => String(i + 1)));
    expect(block.match(/pnpm test:e2e.*/g)).toEqual([
      `pnpm test:e2e --project=\${{ matrix.project }} --shard=\${{ matrix.shard }}/${shards.length}`,
    ]);
    expect(block).toContain('      fail-fast: false\n');
    expect(block).not.toMatch(/^ +exclude:/m);
    // Either would let the job be green without its tests.
    expect(block).not.toContain('continue-on-error');
    expect(block.match(/\bif: .*/g)).toEqual(['if: always()']);
    expect(block).toMatch(
      /^ {10}name: reports-[\w-]+-\$\{\{ matrix\.project \}\}-\$\{\{ matrix\.shard \}\}$/m,
    );
  });

  it('runs both projects that the launch gate wants in `e2e`, on the build of `verify`', () => {
    expect(listed(job(ci, 'e2e'), 'project')).toEqual(siteEvidenceProjects);
    // They test the download that `verify` builds, also once the site is live.
    const build = /- run: pnpm build\n {8}env:\n {10}GITHUB_REPO: .*\n/;
    expect(job(ci, 'e2e').match(build)?.[0]).toBeDefined();
    expect(job(ci, 'e2e').match(build)?.[0]).toBe(job(ci, 'verify').match(build)?.[0]);
  });

  it('runs every project of `pnpm test:e2e:engines` in cross-engine jobs of its own', () => {
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };
    const projects = scripts['test:e2e:engines']!.match(/(?<=--project=)[\w-]+/g)!;
    const engines = job(ci, 'engines');
    expect(projects).toHaveLength(3);
    expect(listed(engines, 'project')).toEqual(projects);
    // An `include` with a project of the list adds the browser to it; any other would be a job without a part.
    expect(
      [...engines.matchAll(/\{ project: ([\w-]+), browser: \w+ \}/g)].map((m) => m[1]),
    ).toEqual(projects);
    expect(engines).toContain('\n      PW_ENGINES: all\n');
  });

  it('keeps overdue facts out of the deploy and reports them in their own workflow', () => {
    const freshness = readFileSync('.github/workflows/freshness.yml', 'utf8');
    expect(deploy).not.toContain('--freshness');
    expect(ci).not.toContain('--freshness');
    expect(freshness).toContain('schedule:');
    expect(freshness).toContain('pull_request:');
    expect(freshness).toContain("continue-on-error: ${{ github.event_name == 'pull_request' }}");
    expect(freshness).toContain('run: node scripts/launch-gate.mjs --freshness');
    expect(freshness).not.toContain('SITE_LIVE');
  });
});

describe('preview workflow invariants', () => {
  it('runs on pull_request only, never pull_request_target', () => {
    expect(preview).toMatch(/^on:\n {2}pull_request:\n\n/m);
    expect(preview).not.toContain('pull_request_target');
  });

  it('skips pull requests from forks and a head branch called main, in every job', () => {
    const ids = [...preview.matchAll(/^ {2}([\w-]+):\n {4}name:/gm)].map((m) => m[1] ?? '');
    expect(ids).toEqual(['build', 'upload', 'csp']);
    for (const id of ids) {
      expect(job(preview, id), id).toMatch(
        /\n {4}if: github\.event\.pull_request\.head\.repo\.full_name == github\.repository && github\.head_ref != 'main'( && [^|\n]+)?\n/,
      );
    }
  });

  it('tests the CSP on the deployed address of this commit, in a job without any secret', () => {
    const upload = job(preview, 'upload');
    expect(upload).toContain('\n    outputs:\n      url: ${{ steps.address.outputs.url }}\n');
    const address = step(preview, 'Print the preview address');
    expect(address).toContain('id: address\n');
    expect(address).toContain('echo "url=$url" >> "$GITHUB_OUTPUT"');

    const csp = job(preview, 'csp');
    expect(csp).toContain('\n    needs: upload\n');
    // Without the Cloudflare secrets there is no address, and the job is skipped.
    expect(csp).toContain(" && needs.upload.outputs.url != ''\n");
    expect(csp).toContain('\n      E2E_BASE_URL: ${{ needs.upload.outputs.url }}\n');
    expect(csp).toContain('run: pnpm test:e2e --grep @deployed');
    expect(csp).toContain('name: preview-out\n          path: out\n');
    expect(csp).not.toMatch(/secrets\.|CLOUDFLARE|CF_TOKEN|continue-on-error/);
  });

  it('has CSP tests with the tag the job selects, and a config that uses its address', () => {
    const spec = readFileSync('tests/e2e/seo.spec.ts', 'utf8');
    expect(spec.match(/\{ tag: '@deployed' \}/g)).toHaveLength(5);
    // The tests that Cloudflare, not our own redirect parser, has to pass (step 0.6, PR #14 review).
    expect(spec).toContain("test.describe('the moved Polish legal page', { tag: '@deployed' }");
    expect(spec).toMatch(
      /'answers 404 for a path of the other language and for an unpublished page',\s+\{ tag: '@deployed' \}/,
    );
    const config = readFileSync('playwright.config.ts', 'utf8');
    expect(config).toContain('process.env.E2E_BASE_URL');
  });

  it('runs the code of the pull request in a job that has no Cloudflare secret', () => {
    const build = job(preview, 'build');
    expect(build).toContain('run: pnpm build');
    expect(build).not.toMatch(/CLOUDFLARE|CF_TOKEN/);
  });

  // Steps of one job share a runner, so nothing from the repository may run next to the token.
  it('runs no repository code in the job that has the token', () => {
    const upload = job(preview, 'upload');
    expect(upload).toContain('\n    needs: build\n');
    const uses = [...upload.matchAll(/uses:\s*([^@\s]+)@/g)].map((m) => m[1]);
    expect(uses).toEqual(['actions/setup-node', 'actions/download-artifact']);
    expect(scripts(upload).join()).not.toMatch(/\b(pnpm|yarn|corepack|node|npm)\b/);
    expect(upload.match(/\bnpx\b.*/g)).toEqual([
      'npx --yes wrangler@4.158.0 pages deploy out --project-name lintel-web --branch="$BRANCH" --commit-dirty=true',
    ]);
  });

  it('passes the whole export from one job to the other', () => {
    const pass = step(preview, 'Pass the static export to the upload job');
    expect(pass).toContain('path: out\n');
    // out/.well-known is a hidden directory, which the action leaves out by default.
    expect(pass).toContain('include-hidden-files: true');
    expect(pass).toContain('if-no-files-found: error');
    const [, name] = pass.match(/\n {10}name: (\S+)/) ?? [];
    expect(job(preview, 'upload')).toContain(`name: ${name}\n          path: out\n`);
  });

  it('builds the redesign: the design flag is v7 on the build step, and only there', () => {
    expect(step(preview, 'Build')).toContain('\n          NEXT_PUBLIC_SITE_DESIGN: v7\n');
    expect(preview.match(/NEXT_PUBLIC_SITE_DESIGN: v7/g)).toHaveLength(1);
  });

  it('never receives SITE_LIVE, so a preview stays noindex', () => {
    expect(preview).not.toContain('SITE_LIVE');
  });

  it('reads releases from the repository in RELEASE_REPO, as production does', () => {
    expect(preview).toContain('GITHUB_REPO: ${{ vars.RELEASE_REPO }}');
  });

  it('never uploads to main, the production branch', () => {
    expect(preview).toContain('[ "$BRANCH" = "main" ]');
    const deploys = preview.split('\n').filter((line) => line.includes('pages deploy'));
    expect(deploys).toHaveLength(1);
    expect(deploys[0]).toContain('pages deploy out --project-name lintel-web --branch="$BRANCH"');
  });

  it('hands each Cloudflare secret to the upload step alone', () => {
    // The only other mention is the presence check, which yields true or false, never a value.
    const rest = preview.replace(
      "CF_TOKEN_PRESENT: ${{ secrets.CLOUDFLARE_API_TOKEN != '' && secrets.CLOUDFLARE_ACCOUNT_ID != '' }}",
      '',
    );
    const [, env = ''] = step(preview, 'Upload to a Cloudflare Pages preview').split(
      '\n        env:\n',
    );
    for (const name of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) {
      expect(rest.split(`secrets.${name}`), name).toHaveLength(2);
      expect(env).toContain(`${name}: \${{ secrets.${name} }}`);
    }
  });

  it('expands no expression inside a run script, so untrusted text stays data', () => {
    const runs = scripts(preview);
    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) expect(run).not.toContain('${{');
  });

  it('passes the branch name through env, never into a script', () => {
    const expansions = preview.split('\n').filter((line) => /\$\{\{[^}]*head_ref/.test(line));
    expect(expansions.map((line) => line.trim())).toEqual(['BRANCH: ${{ github.head_ref }}']);
  });
});
