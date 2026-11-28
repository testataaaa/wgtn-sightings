import { rest, uploadPhoto, photoUrl, hashIp, clientIp, json, configured } from '../lib/db.mjs';
import { SPECIES, BEHAVIOURS, DIRECTIONS, BOUNDS } from '../lib/species.mjs';
import { notify } from '../lib/notify.mjs';

const MAX_PER_10_MIN = 3;
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;

const clean = (s, max) => {
  if (typeof s !== 'string') return null;
  const t = s.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
  return t || null;
};

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  if (!configured()) return json({ error: 'The site is not connected to its database yet.' }, 503);

  let b;
  try { b = await req.json(); } catch { return json({ error: 'The form could not be read. Reload the page and try again.' }, 400); }

  // Honeypot field: real people never fill it in.
  if (b.website) return json({ ok: true, id: null });

  const sp = SPECIES[b.species];
  if (!sp) return json({ error: 'Choose what you saw.' }, 400);

  const lat = Number(b.lat);
  const lng = Number(b.lng);
  if (!(lat >= BOUNDS.south && lat <= BOUNDS.north && lng >= BOUNDS.west && lng <= BOUNDS.east)) {
    return json({ error: 'Move the pin to the water in the Wellington region.' }, 400);
  }

  const now = Date.now();
  const sighted = b.sighted_at ? new Date(b.sighted_at) : new Date(now);
  if (Number.isNaN(sighted.getTime()) || sighted.getTime() > now + 10 * 60e3 || sighted.getTime() < now - 72 * 3600e3) {
    return json({ error: 'The sighting time must be within the last 3 days.' }, 400);
  }

  let count = null;
  if (b.count !== null && b.count !== undefined && b.count !== '') {
    count = Math.round(Number(b.count));
    if (!(count >= 1 && count <= 2000)) return json({ error: 'Enter a number from 1 to 2000, or leave it blank.' }, 400);
  }

  try {
    const ip_hash = await hashIp(clientIp(req, context));
    const since = new Date(now - 10 * 60e3).toISOString();
    const recent = await rest(`sightings?select=id&ip_hash=eq.${ip_hash}&created_at=gte.${encodeURIComponent(since)}`);
    if (recent.length >= MAX_PER_10_MIN) {
      return json({ error: 'You have logged 3 sightings in the last 10 minutes. Wait a few minutes, then try again.' }, 429);
    }

    let photo_path = null;
    if (b.photo) {
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.photo);
      if (!m) return json({ error: 'The photo could not be read. Try a different photo.' }, 400);
      const bytes = Buffer.from(m[1], 'base64');
      if (bytes.length > MAX_PHOTO_BYTES) return json({ error: 'The photo is too large. Try a different photo.' }, 400);
      if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
        return json({ error: 'The photo could not be read. Try a different photo.' }, 400);
      }
      photo_path = `${new Date(now).toISOString().slice(0, 7)}/${crypto.randomUUID()}.jpg`;
      await uploadPhoto(photo_path, bytes);
    }

    const row = {
      sighted_at: sighted.toISOString(),
      species: b.species,
      species_group: sp.group,
      count_est: count,
      calves: ['yes', 'no', 'unsure'].includes(b.calves) ? b.calves : null,
      behaviours: Array.isArray(b.behaviours) ? [...new Set(b.behaviours.filter((x) => BEHAVIOURS.includes(x)))] : [],
      direction: DIRECTIONS.includes(b.direction) ? b.direction : null,
      lat: Math.round(lat * 1e5) / 1e5,
      lng: Math.round(lng * 1e5) / 1e5,
      place: clean(b.place, 80),
      notes: clean(b.notes, 500),
      reporter: clean(b.reporter, 40),
      photo_path,
      in_trouble: b.in_trouble === true,
      ip_hash,
    };

    const [saved] = await rest('sightings', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });

    await notify(saved, photoUrl(photo_path)).catch((e) => console.error('notify', e));
    return json({ ok: true, id: saved.id });
  } catch (e) {
    console.error(e);
    return json({ error: 'The sighting could not be saved. Try again in a minute.' }, 500);
  }
};

export const config = { path: '/api/submit' };
