// Minimal Supabase client using plain fetch, so the site needs no npm packages.
const baseUrl = () => (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const secret = () => (process.env.SUPABASE_SECRET_KEY || '').trim();

export const configured = () => Boolean(baseUrl() && secret());

function authHeaders(extra = {}) {
  const key = secret();
  const h = { apikey: key, ...extra };
  // Legacy service_role keys are JWTs and also go in Authorization. New sb_secret_ keys go in apikey only.
  if (!key.startsWith('sb_')) h.Authorization = `Bearer ${key}`;
  return h;
}

export async function rest(path, opts = {}) {
  const res = await fetch(`${baseUrl()}/rest/v1/${path}`, {
    ...opts,
    headers: authHeaders({ 'Content-Type': 'application/json', ...(opts.headers || {}) }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Database error ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

export async function uploadPhoto(path, bytes) {
  const res = await fetch(`${baseUrl()}/storage/v1/object/photos/${path}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false', 'Cache-Control': '31536000' }),
    body: bytes,
  });
  if (!res.ok) throw new Error(`Photo upload error ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

export async function deletePhoto(path) {
  if (!path) return;
  const res = await fetch(`${baseUrl()}/storage/v1/object/photos/${path}`, { method: 'DELETE', headers: authHeaders() });
  if (!res.ok && res.status !== 404) console.error('photo delete', res.status);
}

export const photoUrl = (path) =>
  path ? `${baseUrl()}/storage/v1/object/public/photos/${path}` : null;

export async function hashIp(ip) {
  const salt = process.env.IP_SALT || process.env.ADMIN_TOKEN || 'wgtn-sightings';
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export const clientIp = (req, context) =>
  context?.ip || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown';

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

export function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN || '';
  const given = req.headers.get('x-admin-token') || '';
  if (expected.length < 12 || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
