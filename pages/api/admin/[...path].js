import { callApi, dropSession, keepSession, ownPage, sessionOf } from '../../../lib/admin/server';

/** An answer may carry a picture; the API itself takes up to 1 MB. */
export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

const METHODS = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'];
const EXPIRED = { code: 'AUTH_SESSION_EXPIRED', message: 'Сессия истекла. Войдите ещё раз.' };

/** Both steps of the sign-in answer without the tokens: they go to the cookies. */
async function signIn(req, res, step) {
  const { access } = sessionOf(req);
  if (step !== 'sign-in' && !access) return res.status(401).json(EXPIRED);
  const answer = await callApi(req, 'POST', `auth/${step}`, { token: step === 'sign-in' ? undefined : access, body: step === 'setup' ? undefined : req.body });
  if (answer.status !== 200) return res.status(answer.status).json(answer.body);
  const { session, ...body } = answer.body;
  if (session) keepSession(res, session, step === 'sign-in');
  return res.status(200).json(body);
}

async function signOut(req, res) {
  const { access } = sessionOf(req);
  if (access) await callApi(req, 'POST', 'auth/sign-out', { token: access });
  dropSession(res);
  return res.status(204).end();
}

/** The admin's pages call the API through here: the browser holds no tokens and needs no other address. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!METHODS.includes(req.method)) return res.status(405).json({ code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' });
  if (!ownPage(req)) return res.status(403).json({ code: 'ACCESS_FORBIDDEN', message: 'Нет доступа.' });
  const parts = req.query.path;
  if (!parts.every((part) => /^[\w-]+$/.test(part))) return res.status(404).json({ code: 'RESOURCE_NOT_FOUND', message: 'Not found' });
  if (parts[0] === 'auth') {
    if (req.method !== 'POST' || parts.length !== 2 || !['sign-in', 'setup', 'code', 'sign-out'].includes(parts[1])) return res.status(404).json({ code: 'RESOURCE_NOT_FOUND', message: 'Not found' });
    return parts[1] === 'sign-out' ? signOut(req, res) : signIn(req, res, parts[1]);
  }
  const query = new URL(req.url, 'http://site').search;
  const body = req.method === 'GET' || req.method === 'DELETE' ? undefined : req.body || {};
  const send = (token) => callApi(req, req.method, `${parts.join('/')}${query}`, { token, body });
  const { access, refresh } = sessionOf(req);
  let answer = access ? await send(access) : { status: 401, body: EXPIRED };
  if (answer.status === 401 && refresh) {
    const renewed = await callApi(req, 'POST', 'auth/refresh', { body: { refresh_token: refresh } });
    if (renewed.status === 200) {
      keepSession(res, renewed.body.session);
      answer = await send(renewed.body.session.access_token);
    } else if (renewed.status !== 401) answer = renewed;
    if (answer.status === 401) dropSession(res);
  }
  if (answer.body === null) return res.status(answer.status).end();
  return res.status(answer.status).json(answer.body);
}
