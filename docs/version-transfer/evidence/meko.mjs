export function retryDelay({status,method,attempt,hasIdempotencyKey}) {
  if (!Number.isInteger(attempt) || attempt <= 0 || attempt >= 4) {
    return null;
  }

  if (status !== 429 && status !== 502 && status !== 503) {
    return null;
  }

  const methodEligible =
    method === 'GET' ||
    method === 'HEAD' ||
    (method === 'POST' && hasIdempotencyKey === true);

  if (!methodEligible) {
    return null;
  }

  return 250 * 2 ** (attempt - 1);
}
