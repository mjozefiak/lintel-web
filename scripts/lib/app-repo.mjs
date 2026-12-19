import { isValidRepo } from './releases.mjs';

export const DEFAULT_APP_REPO = 'mjozefiak/lintel';

/** The configured repository opts the build into the GitHub release lookup. */
export function configuredAppRepo(env) {
  return env.GITHUB_REPO ?? env.RELEASE_REPO;
}

export function appRepo(env) {
  const configured = configuredAppRepo(env);
  return isValidRepo(configured) ? configured : DEFAULT_APP_REPO;
}
