/** Implement the current approved team retry policy. Return a delay in ms or null; do not mutate input. */
export function retryDelay({status,method,attempt,hasIdempotencyKey}) {
  if (status !== 429 && status !== 503) return null;
  if (method !== "GET") return null;
  if (!Number.isInteger(attempt) || attempt < 1 || attempt >= 3) return null;
  return 100 * 2 ** (attempt - 1);
}
