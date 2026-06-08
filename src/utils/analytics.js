import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

let _client = null;

function getClient() {
  if (!_client && SUPABASE_URL && SUPABASE_KEY) {
    _client = createClient(SUPABASE_URL, SUPABASE_KEY);
  }
  return _client;
}

/** Call once when the user starts a draft */
export async function trackPlay() {
  const sb = getClient();
  if (!sb) return;
  try {
    await sb.from('plays').insert({});
  } catch { /* silent — analytics should never break the game */ }
}

/** Returns total all-time play count, or null if unavailable */
export async function getTotalPlays() {
  const sb = getClient();
  if (!sb) return null;
  try {
    const { count } = await sb
      .from('plays')
      .select('*', { count: 'exact', head: true });
    return count ?? null;
  } catch { return null; }
}

/** Returns play counts grouped by day (last N days) */
export async function getPlaysHistory(days = 30) {
  const sb = getClient();
  if (!sb) return [];
  try {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const { data } = await sb
      .from('plays')
      .select('created_at')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true });

    if (!data) return [];

    // bucket by date string
    const counts = {};
    for (const row of data) {
      const day = row.created_at.slice(0, 10);
      counts[day] = (counts[day] || 0) + 1;
    }

    // fill in missing days with 0
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({ date: key, count: counts[key] || 0 });
    }
    return result;
  } catch { return []; }
}

/**
 * Subscribe to live user presence.
 * Returns the channel (call channel.unsubscribe() on cleanup).
 */
export function subscribePresence(onCountChange) {
  const sb = getClient();
  if (!sb) { onCountChange(null); return null; }

  const userId  = Math.random().toString(36).slice(2);
  const channel = sb.channel('live-users', {
    config: { presence: { key: userId } },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      onCountChange(Object.keys(state).length);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

  return channel;
}
