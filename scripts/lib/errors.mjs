// What a build may print or store about a failure. An exception raised by a request can quote what
// was sent, the token included, so none of its text is ever passed on.

/** A failure described by this repository: a fixed code and a text without secrets. */
export class ReleaseError extends Error {
  /**
   * @param {'bad-token' | 'http-status' | 'bad-response' | 'bad-release' | 'bad-feed' | 'request-failed'} code
   * @param {string} reason
   */
  constructor(code, reason) {
    super(code === 'request-failed' ? `${code} (${reason})` : `${code}: ${reason}`);
    this.name = 'ReleaseError';
    this.code = code;
  }
}

const ERROR_NAMES = ['AbortError', 'SyntaxError', 'TimeoutError', 'TypeError'];
const SYSTEM_CODE = /^[A-Z][A-Z0-9_]{1,40}$/;

/**
 * `error` itself when this repository wrote it, otherwise only its kind and system error code.
 * @param {unknown} error
 * @returns {ReleaseError}
 */
export function safeError(error) {
  if (error instanceof ReleaseError) return error;
  const { name, code, cause } = /** @type {{ name?: unknown, code?: unknown, cause?: any }} */ (
    error ?? {}
  );
  const system = [cause?.code, code].find((c) => typeof c === 'string' && SYSTEM_CODE.test(c));
  const kind = ERROR_NAMES.find((known) => known === name) ?? 'Error';
  return new ReleaseError('request-failed', system ? `${kind}, ${system}` : kind);
}
