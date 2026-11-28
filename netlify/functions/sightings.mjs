import { rest, photoUrl, json, configured, isAdmin } from '../lib/db.mjs';

const COLUMNS = 'id,created_at,sighted_at,species,species_group,count_est,calves,behaviours,direction,lat,lng,place,notes,reporter,photo_path,in_trouble,confirmations,hidden';

const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  let s = Array.isArray(v) ? v.join('; ') : String(v);
  // Stop spreadsheet apps treating user text as a formula.
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default async (req) => {
  const url = new URL(req.url);
  const appConfig = {
    ntfyTopic: (process.env.NTFY_TOPIC || '').trim() || null,
    ntfyServer: (process.env.NTFY_SERVER || 'https://ntfy.sh').trim().replace(/\/$/, ''),
  };
  if (!configured()) return json({ sightings: [], config: appConfig, notConfigured: true });

  const admin = isAdmin(req);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1), 3650);
  const since = new Date(Date.now() - days * 86400e3).toISOString();
  const hiddenFilter = admin ? '' : '&hidden=eq.false';

  try {
    const rows = await rest(
      `sightings?select=${COLUMNS}&sighted_at=gte.${encodeURIComponent(since)}${hiddenFilter}&order=sighted_at.desc&limit=2000`,
    );
    const sightings = rows.map(({ photo_path, ...r }) => ({ ...r, photo_url: photoUrl(photo_path) }));

    if (url.searchParams.get('format') === 'csv') {
      const cols = ['id', 'sighted_at', 'species', 'species_group', 'count_est', 'calves', 'behaviours', 'direction',
        'lat', 'lng', 'place', 'notes', 'in_trouble', 'confirmations', 'photo_url'];
      const body = [cols.join(','), ...sightings.filter((s) => !s.hidden).map((s) => cols.map((c) => csvCell(s[c])).join(','))].join('\n');
      return new Response(body, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="wellington-sightings.csv"',
        },
      });
    }

    return json({ sightings, config: appConfig, admin }, 200, admin ? {} : { 'Cache-Control': 'public, max-age=15' });
  } catch (e) {
    console.error(e);
    return json({ error: 'Sightings could not be loaded.', config: appConfig }, 500);
  }
};

export const config = { path: '/api/sightings' };
