import { createHmac } from 'crypto';
import { isIP } from 'net';

/** On this machine the admin talks to the local stand (`kailauz-api/scripts/admin-stand.ts`), never to the live API by accident. */
const LIVE = process.env.NODE_ENV === 'production';
const API_URL = process.env.KAILAUZ_API_URL || (LIVE ? 'https://kailauz-api-fda8ac9e4f42.herokuapp.com/v1' : 'http://127.0.0.1:3190/v1');
const TIMEOUT_MS = 25_000;

/** The session lives in cookies only this server reads; the page never gets the tokens. */
const PREFIX = LIVE ? '__Host-' : '';
const ACCESS = `${PREFIX}kailauz-staff`;
const REFRESH = `${PREFIX}kailauz-staff-refresh`;
const REFRESH_DAYS = 7;
const cookie = (name, value, seconds) => `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${LIVE ? '; Secure' : ''}`;

/** `half`: only the password was given, so there is nothing to renew yet. */
export function keepSession(res, session, half = false) {
  res.setHeader('Set-Cookie', [
    cookie(ACCESS, session.access_token, session.expires_in),
    half ? cookie(REFRESH, '', 0) : cookie(REFRESH, session.refresh_token, REFRESH_DAYS * 86_400),
  ]);
}
export const dropSession = (res) => res.setHeader('Set-Cookie', [cookie(ACCESS, '', 0), cookie(REFRESH, '', 0)]);
export const sessionOf = (req) => ({ access: req.cookies[ACCESS], refresh: req.cookies[REFRESH] });

/** The person's own address, signed: the API sees only this server's. Vercel supplies the header; elsewhere only the socket is trusted. */
function client(req) {
  const forwarded = req.headers['x-vercel-forwarded-for'];
  const ip = process.env.VERCEL === '1' ? String(forwarded || '').split(',')[0].trim() : String(req.socket?.remoteAddress || '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !isIP(ip)) return {};
  const at = Math.floor(Date.now() / 1000);
  return { 'x-kailauz-client': `${ip}|${at}|${createHmac('sha256', key).update(`staff-client:v1:${ip}|${at}`).digest('hex')}` };
}

export async function callApi(req, method, path, { token, body } = {}) {
  try {
    const response = await fetch(`${API_URL}/admin/${path}`, {
      method,
      headers: { ...client(req), ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  } catch (error) {
    console.error(JSON.stringify({ event: 'admin.api_unavailable', reason: String(error?.name || 'unknown') }));
    return { status: 503, body: { code: 'SERVICE_UNAVAILABLE', message: 'Сервер не отвечает. Попробуйте ещё раз немного позже.' } };
  }
}

/** Only the admin's own pages may call it: SameSite cookies stop other sites, this stops the rest. */
export function ownPage(req) {
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return false;
  if (req.method === 'GET') return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
