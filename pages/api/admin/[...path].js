import { callApi, dropSession, keepSession, ownPage, sessionOf } from '../../../lib/admin/server';

/** An answer may carry a picture; the API itself takes up to 1 MB. */
export const config = { api: { bodyParser: { sizeLimit: '1mb' } } };

const METHODS = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'];
const EXPIRED = { code: 'AUTH_SESSION_EXPIRED', message: 'Сессия истекла. Войдите ещё раз.' };

/** The sign-in answers without the token: it goes to the cookie. */
async function signIn(req, res) {
  const answer = await callApi(req, 'POST', 'auth/sign-in', { body: req.body });
  if (answer.status !== 200) return res.status(answer.status).json(answer.body);
  keepSession(res, answer.body.session);
  return res.status(204).end();
}

async function signOut(req, res) {
  const token = sessionOf(req);
  if (token) await callApi(req, 'POST', 'auth/sign-out', { token });
  dropSession(res);
  return res.status(204).end();
}

async function requestCode(req, res) {
  const answer = await callApi(req, 'POST', 'auth/code', { body: req.body });
  return res.status(answer.status).json(answer.body);
}

const AUTH = { code: requestCode, 'sign-in': signIn, 'sign-out': signOut };

/** The admin's pages call the API through here: the browser holds no token and needs no other address. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!METHODS.includes(req.method)) return res.status(405).json({ code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' });
  if (!ownPage(req)) return res.status(403).json({ code: 'ACCESS_FORBIDDEN', message: 'Нет доступа.' });
  const parts = req.query.path;
  if (!parts.every((part) => /^[\w-]+$/.test(part))) return res.status(404).json({ code: 'RESOURCE_NOT_FOUND', message: 'Not found' });
  if (parts[0] === 'auth') {
    if (req.method !== 'POST' || parts.length !== 2 || !Object.hasOwn(AUTH, parts[1])) return res.status(404).json({ code: 'RESOURCE_NOT_FOUND', message: 'Not found' });
    return AUTH[parts[1]](req, res);
  }
  const query = new URL(req.url, 'http://site').search;
  const body = req.method === 'GET' || req.method === 'DELETE' ? undefined : req.body || {};
  const token = sessionOf(req);
  const answer = token ? await callApi(req, req.method, `${parts.join('/')}${query}`, { token, body }) : { status: 401, body: EXPIRED };
  if (answer.status === 401) dropSession(res);
  if (answer.body === null) return res.status(answer.status).end();
  return res.status(answer.status).json(answer.body);
}
