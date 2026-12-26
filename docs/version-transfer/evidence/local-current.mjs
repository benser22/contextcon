export function retryDelay({ status, method, attempt, hasIdempotencyKey }) {
  const retryableStatus = status === 429 || status === 502 || status === 503;
  if (!retryableStatus) return null;

  const methodEligible =
    method === "GET" ||
    method === "HEAD" ||
    (method === "POST" && hasIdempotencyKey === true);
  if (!methodEligible) return null;

  if (!Number.isInteger(attempt) || attempt < 1 || attempt >= 4) return null;

  return 250 * 2 ** (attempt - 1);
}
