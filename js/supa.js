// A small Supabase client: email/password auth and table reads/writes over
// Supabase's REST API. No outside library, so the app has nothing to download.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=6.0';
import { readJSON, writeJSON } from './util.js?v=6.0';

const AUTH_KEY = 'mb.auth';
const base = SUPABASE_URL.replace(/\/+$/, '');

export const isConfigured = () =>
  /^https?:\/\//.test(SUPABASE_URL) && SUPABASE_KEY && !SUPABASE_KEY.startsWith('PASTE_');

export class AuthError extends Error {}
export class OfflineError extends Error {}

let auth = readJSON(AUTH_KEY, null);
const listeners = new Set();

export const getUser = () => (auth ? auth.user : null);
export const onAuthChange = (fn) => listeners.add(fn);

function setAuth(next) {
  auth = next;
  if (next) writeJSON(AUTH_KEY, next);
  else localStorage.removeItem(AUTH_KEY);
  listeners.forEach((fn) => fn(getUser()));
}

async function call(path, { method = 'GET', body, headers = {}, token, timeout = 12000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(base + path, {
      method,
      signal: ctrl.signal,
      headers: {
        apikey: SUPABASE_KEY,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new OfflineError('Could not reach the server');
  } finally {
    clearTimeout(t);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && (data.msg || data.message || data.error_description || data.error)) || `HTTP ${res.status}`;
    const err = res.status === 401 || res.status === 403 ? new AuthError(msg) : new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

function fromTokenResponse(d) {
  return {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Date.now() + (d.expires_in || 3600) * 1000,
    user: { id: d.user.id, email: d.user.email },
  };
}

export async function signIn(email, password) {
  const d = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
  setAuth(fromTokenResponse(d));
  return getUser();
}

// Returns 'signed-in' when the account is usable right away, or 'confirm-email'
// when Supabase still wants the address confirmed first.
export async function signUp(email, password) {
  const d = await call('/auth/v1/signup', { method: 'POST', body: { email, password } });
  if (d && d.access_token) {
    setAuth(fromTokenResponse(d));
    return 'signed-in';
  }
  return 'confirm-email';
}

export async function signOut() {
  const token = auth && auth.access_token;
  setAuth(null);
  if (token) {
    try { await call('/auth/v1/logout', { method: 'POST', token, body: {} }); } catch { /* already signed out locally */ }
  }
}

let refreshing = null;
async function refresh() {
  if (!auth) throw new AuthError('Not signed in');
  if (!refreshing) {
    refreshing = call('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: auth.refresh_token },
    })
      .then((d) => setAuth(fromTokenResponse(d)))
      .catch((e) => {
        // A rejected refresh token means the sign-in is over; a network error does not.
        if (e instanceof AuthError || e.status === 400) setAuth(null);
        throw e;
      })
      .finally(() => { refreshing = null; });
  }
  await refreshing;
}

async function token() {
  if (!auth) throw new AuthError('Not signed in');
  if (Date.now() > auth.expires_at - 60000) await refresh();
  return auth.access_token;
}

// Authenticated REST call with one retry after refreshing the token.
export async function rest(path, opts = {}) {
  try {
    return await call('/rest/v1/' + path, { ...opts, token: await token() });
  } catch (e) {
    if (e instanceof AuthError && auth) {
      await refresh();
      return call('/rest/v1/' + path, { ...opts, token: auth.access_token });
    }
    throw e;
  }
}
