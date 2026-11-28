// Sends push alerts through ntfy (https://ntfy.sh). Subscribers use the free ntfy app.
import { SPECIES, DIRECTION_WORDS } from './species.mjs';

const PRIORITY = { orca: 4, whales: 4, dolphins: 3, other: 3 };

const timeFmt = new Intl.DateTimeFormat('en-NZ', {
  timeZone: 'Pacific/Auckland', weekday: 'short', hour: 'numeric', minute: '2-digit',
});

export async function notify(s, photo) {
  const base = (process.env.NTFY_TOPIC || '').trim();
  if (!base) return;
  const server = (process.env.NTFY_SERVER || 'https://ntfy.sh').trim().replace(/\/$/, '');
  const site = (process.env.SITE_URL || process.env.URL || '').trim().replace(/\/$/, '');
  const sp = SPECIES[s.species] || SPECIES.other;

  const title = `${sp.name}${s.count_est ? ` (${s.count_est})` : ''}${s.place ? ` - ${s.place}` : ''}`;
  const lines = [`Seen ${timeFmt.format(new Date(s.sighted_at))}`];
  if (s.direction) lines.push(s.direction === 'Milling' ? 'Milling around' : `Heading ${DIRECTION_WORDS[s.direction]}`);
  if (s.behaviours?.length) lines.push(s.behaviours.join(', '));
  if (s.calves === 'yes') lines.push('Calves present');
  if (s.notes) lines.push(s.notes.length > 160 ? `${s.notes.slice(0, 157)}...` : s.notes);
  if (s.in_trouble) lines.push('Reported as stranded, entangled or injured. DOC: 0800 362 468');

  const payload = {
    title,
    message: lines.join('\n'),
    tags: [sp.group === 'dolphins' ? 'dolphin' : 'whale'],
    priority: s.in_trouble ? 5 : PRIORITY[sp.group],
    ...(site ? { click: `${site}/#s-${s.id}` } : {}),
    // Photos go out unmoderated, so they are only attached when NTFY_ATTACH_PHOTOS=true.
    ...(photo && process.env.NTFY_ATTACH_PHOTOS === 'true' ? { attach: photo, filename: 'sighting.jpg' } : {}),
  };
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.NTFY_TOKEN) headers.Authorization = `Bearer ${process.env.NTFY_TOKEN}`;

  // Every sighting goes to the main topic and to its species-group topic (orca, whales, dolphins, other).
  const topics = [base, `${base}-${sp.group}`];
  await Promise.all(topics.map((topic) =>
    fetch(server, {
      method: 'POST', headers, body: JSON.stringify({ topic, ...payload }),
      signal: AbortSignal.timeout(6000),
    }).then((r) => { if (!r.ok) console.error('ntfy', topic, r.status); })
      .catch((e) => console.error('ntfy', topic, e.message)),
  ));
}
