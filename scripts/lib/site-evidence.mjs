import { execFileSync } from 'node:child_process';
import { e2eTestDir } from './site-test-paths.mjs';

/** The single location of the Playwright JSON report read by the launch gate. */
export const siteEvidenceReport = '.site-evidence/playwright-report.json';
export const siteEvidenceCommand = 'pnpm test:e2e';
/** Default projects of playwright.config.ts; ci.yml runs them in parts, and in one report once live, as deploy.yml. */
export const siteEvidenceProjects = ['desktop', 'mobile'];

/** The SHA of the checkout under test: GITHUB_SHA in CI, otherwise HEAD. */
export function currentCommit(env = process.env, cwd = process.cwd()) {
  const sha = env.GITHUB_SHA?.trim();
  if (sha) return sha;
  try {
    return (
      execFileSync('git', ['-C', cwd, 'rev-parse', 'HEAD'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || undefined
    );
  } catch {
    return undefined;
  }
}

function testProblem(test) {
  const annotations = Array.isArray(test.annotations) ? test.annotations : [];
  const blocked = annotations.find((entry) => entry?.type === 'skip' || entry?.type === 'fixme');
  if (blocked) return `annotation ${blocked.type}`;
  if (test.expectedStatus === 'failed') return 'expected failure';
  if (test.expectedStatus !== 'passed') return `expectedStatus ${test.expectedStatus ?? 'missing'}`;
  if (test.status === 'flaky') return 'flaky (passed on retry)';
  const results = Array.isArray(test.results) ? test.results : [];
  if (!results.length) return 'no result';
  const last = results[results.length - 1];
  if (last?.status !== 'passed') return `last result ${last?.status ?? 'missing'}`;
  if (test.status !== 'expected') return `status ${test.status ?? 'missing'}`;
  return null;
}

function collectTests(report, claimId) {
  const matches = [];
  const visit = (suite, titles) => {
    if (!suite || typeof suite !== 'object') return;
    const path = typeof suite.title === 'string' && suite.title ? [...titles, suite.title] : titles;
    for (const spec of Array.isArray(suite.specs) ? suite.specs : []) {
      if (!spec || typeof spec.title !== 'string') continue;
      const fullTitle = [...path, spec.title].join(' › ');
      if (!fullTitle.includes(`[${claimId}]`)) continue;
      for (const test of Array.isArray(spec.tests) ? spec.tests : [])
        if (test && typeof test === 'object')
          matches.push({ fullTitle, file: `${e2eTestDir}/${spec.file}`, title: spec.title, test });
    }
    for (const child of Array.isArray(suite.suites) ? suite.suites : []) visit(child, path);
  };
  for (const suite of Array.isArray(report.suites) ? report.suites : []) visit(suite, []);
  return matches;
}

/**
 * Checks the Playwright JSON report for one site claim: the report must be for this commit
 * and every test whose full title carries `[claimId]` must have passed without skips or retries.
 * The cited test (`file` and `title`) must be one of them: a claim that cites two tests needs both.
 * Returns true when the evidence holds, otherwise a message with the reason and the command.
 */
export function verifySiteTestReport(
  raw,
  { claimId, file, title, commit, path = siteEvidenceReport, command = siteEvidenceCommand } = {},
) {
  const hint = `run \`${command}\` for the current commit to write ${path}`;
  if (raw === undefined) return `no test report at ${path} (${hint})`;
  let report;
  try {
    report = JSON.parse(raw);
  } catch (error) {
    return `test report ${path} is not valid JSON (${error?.message ?? 'parse error'}); ${hint}`;
  }
  if (!report || typeof report !== 'object' || Array.isArray(report))
    return `test report ${path} is not an object; ${hint}`;
  const metadata = report.config?.metadata;
  const reportCommit = typeof metadata?.commit === 'string' ? metadata.commit.trim() : '';
  if (!reportCommit) return `test report ${path} names no commit; ${hint}`;
  if (!commit?.trim()) return `cannot determine the current commit to check ${path}; ${hint}`;
  if (reportCommit.toLowerCase() !== commit.trim().toLowerCase())
    return `test report ${path} is for commit ${reportCommit}, not ${commit.trim()}; ${hint}`;
  const matches = collectTests(report, claimId);
  if (!matches.length) return `no test titled with [${claimId}] in ${path}; ${hint}`;
  if (!matches.some((match) => match.file === file && match.title === title))
    return `cited test "${title}" of ${file} is not in ${path} with [${claimId}]; ${hint}`;
  const failures = [];
  const passed = new Map();
  for (const { file: testFile, fullTitle, test } of matches) {
    const problem = testProblem(test);
    if (problem) failures.push(`"${fullTitle}" [${test.projectName ?? 'unknown'}] ${problem}`);
    else {
      const key = `${testFile}\0${fullTitle}`;
      if (!passed.has(key)) passed.set(key, new Set());
      passed.get(key).add(test.projectName);
    }
  }
  for (const [key, projects] of passed) {
    const [testFile, fullTitle] = key.split('\0');
    for (const project of siteEvidenceProjects)
      if (!projects.has(project))
        failures.push(`"${fullTitle}" of ${testFile} has no passing result in project ${project}`);
  }
  if (failures.length)
    return `site-test [${claimId}] did not pass in ${path}: ${failures.join('; ')}; ${hint}`;
  return true;
}

/** Tags of claims that cite `site | test:` evidence; the deploy picks its tests from them. */
export function siteEvidenceTags(records, references) {
  const tags = new Set();
  for (const record of records) {
    const parsed = references(record?.verifiedIn, record);
    if (!parsed || parsed.tag !== 'site') continue;
    for (const reference of parsed.references)
      if (reference.kind === 'site-test' && record.id) tags.add(record.id);
  }
  return [...tags].sort();
}
