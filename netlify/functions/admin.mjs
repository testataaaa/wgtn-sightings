import { rest, json, configured, isAdmin, deletePhoto, UUID_RE } from '../lib/db.mjs';

// Moderation: hide, show or permanently delete a sighting. Needs the ADMIN_TOKEN.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  if (!configured()) return json({ error: 'Not configured.' }, 503);
  if (!isAdmin(req)) {
    // Slow down password guessing.
    await new Promise((r) => setTimeout(r, 1500));
    return json({ error: 'Wrong admin password.' }, 401);
  }
  let b;
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  if (!UUID_RE.test(b.id || '')) return json({ error: 'Unknown sighting.' }, 400);
  try {
    if (b.action === 'hide' || b.action === 'show') {
      await rest(`sightings?id=eq.${b.id}`, { method: 'PATCH', body: JSON.stringify({ hidden: b.action === 'hide' }) });
    } else if (b.action === 'delete') {
      const rows = await rest(`sightings?id=eq.${b.id}&select=photo_path`);
      await rest(`sightings?id=eq.${b.id}`, { method: 'DELETE' });
      if (rows[0]?.photo_path) await deletePhoto(rows[0].photo_path);
    } else {
      return json({ error: 'Unknown action.' }, 400);
    }
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'That change could not be saved.' }, 500);
  }
};

export const config = { path: '/api/admin' };
