import { rest, configured } from '../lib/db.mjs';

// Runs once a day so the Supabase free project always has activity and is not paused.
export default async () => {
  if (!configured()) return;
  try {
    await rest('sightings?select=id&limit=1');
  } catch (e) {
    console.error('keepalive', e.message);
  }
};

export const config = { schedule: '@daily' };
