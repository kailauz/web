/** The session is over: the page goes back to the sign-in. */
export const SIGNED_OUT = 'kailauz-admin-signed-out';

/** A call to the API through this site's own server. What went wrong comes as an error with the text to show. */
export async function api(method, path, body) {
  let response;
  try {
    response = await fetch(`/api/admin/${path}`, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body && JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error('Нет связи. Проверьте интернет.'), { code: 'OFFLINE' });
  }
  const text = await response.text();
  const answer = text ? JSON.parse(text) : null;
  if (response.ok) return answer;
  if (response.status === 401 && !path.startsWith('auth/')) window.dispatchEvent(new Event(SIGNED_OUT));
  const message = response.status === 504 ? 'Сервер не отвечает. Попробуйте ещё раз немного позже.' : answer?.message;
  throw Object.assign(new Error(message || 'Не получилось. Попробуйте ещё раз.'), { code: answer?.code, status: response.status });
}
