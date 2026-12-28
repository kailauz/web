const API_URL = process.env.KAILAUZ_API_URL || 'https://kailauz-api-fda8ac9e4f42.herokuapp.com/v1';
const API_TIMEOUT_MS = 5000;

/** What the API has for a page behind a link: the answer, `null` when there is no such thing, `undefined` when it did not answer. */
export async function fromApi(path, event) {
  try {
    const response = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (response.ok) return await response.json();
    if (response.status === 404) return null;
    console.error(event, { status: response.status });
  } catch (error) {
    console.error(event, { reason: error.name });
  }
  return undefined;
}
