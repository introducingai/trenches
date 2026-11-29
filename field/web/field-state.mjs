const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Each read lets the server archive another bounded batch of elapsed rounds.
// After two short retries, return control to the ordinary polling interval.
export async function readFieldState(api, { isCurrent, onRetry, wait = sleep }) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await api('/api/state');
    } catch (error) {
      if (attempt >= 2 || error.status !== 503 || !/^[1-5]$/.test(error.retryAfter) || !isCurrent()) {
        throw error;
      }
      onRetry(error);
      await wait(Number(error.retryAfter) * 1000);
      if (!isCurrent()) throw error;
    }
  }
}
