import { rest, hashIp, clientIp, json, configured, UUID_RE } from '../lib/db.mjs';

// "I can see them too": one confirmation per sighting per person.
export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  if (!configured()) return json({ error: 'The site is not connected to its database yet.' }, 503);
  let b;
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  if (!UUID_RE.test(b.id || '')) return json({ error: 'Unknown sighting.' }, 400);
  try {
    const iph = await hashIp(clientIp(req, context));
    const n = await rest('rpc/confirm_sighting', { method: 'POST', body: JSON.stringify({ sid: b.id, iph }) });
    return json({ ok: true, confirmations: n });
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not save that. Try again.' }, 500);
  }
};

export const config = { path: '/api/confirm' };
