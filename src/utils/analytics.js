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

/** Returns exact play count for today — avoids the 1000-row default page limit */
export async function getTodayPlays() {
  const sb = getClient();
  if (!sb) return null;
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { count } = await sb
      .from('plays')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString());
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
      .order('created_at', { ascending: true })
      .limit(100000);

    if (!data) return [];

    // bucket by local date string (en-CA gives YYYY-MM-DD in local timezone)
    const counts = {};
    for (const row of data) {
      const day = new Date(row.created_at).toLocaleDateString('en-CA');
      counts[day] = (counts[day] || 0) + 1;
    }

    // fill in missing days with 0 — use local date to match bucket keys
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-CA');
      result.push({ date: key, count: counts[key] || 0 });
    }
    return result;
  } catch { return []; }
}

// ── Leaderboard ───────────────────────────────────────────────────────────────

/**
 * Submit (or update if better) a leaderboard entry for a username.
 * Only keeps the user's best score — won't overwrite with a worse run.
 * Returns { ok, unchanged? } — unchanged=true if existing score was already better.
 *
 * NOTE: era_mode column requires migration:
 *   ALTER TABLE leaderboard ADD COLUMN era_mode TEXT DEFAULT 'modern';
 *
 * NOTE: blind column requires migration:
 *   ALTER TABLE leaderboard ADD COLUMN blind BOOLEAN DEFAULT FALSE;
 */
export async function submitLeaderboard({ username, wins, losses, ties, ovr, mode, eraMode, blind, madePlayoffs, wonSuperBowl }) {
  const sb = getClient();
  if (!sb) return { ok: false };
  try {
    const { data: existing } = await sb
      .from('leaderboard')
      .select('wins, ovr')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      const isBetter = wins > existing.wins || (wins === existing.wins && ovr > existing.ovr);
      if (!isBetter) return { ok: true, unchanged: true };
    }

    const { error } = await sb.from('leaderboard').upsert({
      username,
      wins, losses, ties, ovr, mode,
      era_mode: eraMode || 'modern',
      blind: blind ?? false,
      made_playoffs: madePlayoffs,
      won_super_bowl: wonSuperBowl,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'username' });

    if (error) throw error;
    return { ok: true };
  } catch { return { ok: false }; }
}

/**
 * Fetch leaderboard entries sorted by wins desc, OVR desc.
 * period:      'all' | 'week' | 'today'
 * modeFilter:  'all' | 'casual' | 'pro'
 * eraFilter:   'all' | 'modern' | '2000s' | '1990s' | '1980s' | '1970s'
 * statsFilter: 'all' | 'stats' (showRatings=true) | 'blind' (showRatings=false)
 *
 * NOTE: era_mode column requires migration:
 *   ALTER TABLE leaderboard ADD COLUMN era_mode TEXT DEFAULT 'modern';
 * NOTE: blind column requires migration:
 *   ALTER TABLE leaderboard ADD COLUMN blind BOOLEAN DEFAULT FALSE;
 */
export async function getLeaderboard(period = 'all', limit = 100, modeFilter = 'all', eraFilter = 'all', statsFilter = 'all') {
  const sb = getClient();
  if (!sb) return [];
  try {
    let query = sb
      .from('leaderboard')
      .select('username, wins, losses, ties, ovr, mode, era_mode, blind, made_playoffs, won_super_bowl, updated_at')
      .order('wins', { ascending: false })
      .order('ovr',  { ascending: false })
      .limit(limit);

    if (modeFilter !== 'all') {
      query = query.eq('mode', modeFilter);
    }

    if (eraFilter !== 'all') {
      query = query.eq('era_mode', eraFilter);
    }

    if (statsFilter === 'blind') {
      query = query.eq('blind', true);
    } else if (statsFilter === 'stats') {
      query = query.eq('blind', false);
    }

    if (period === 'today') {
      const d = new Date(); d.setHours(0, 0, 0, 0);
      query = query.gte('updated_at', d.toISOString());
    } else if (period === 'week') {
      const d = new Date(); d.setDate(d.getDate() - 7);
      query = query.gte('updated_at', d.toISOString());
    }

    const { data } = await query;
    return data || [];
  } catch { return []; }
}

/**
 * Returns a username's rank (1-based) for a given period + mode + era + stats filter, or null if not found.
 * modeFilter:  'all' | 'casual' | 'pro'
 * eraFilter:   'all' | 'modern' | '2000s' | '1990s' | '1980s' | '1970s'
 * statsFilter: 'all' | 'stats' | 'blind'
 */
export async function getMyRank(username, period = 'all', modeFilter = 'all', eraFilter = 'all', statsFilter = 'all') {
  if (!username) return null;
  try {
    const entries = await getLeaderboard(period, 500, modeFilter, eraFilter, statsFilter);
    const idx = entries.findIndex(e => e.username === username);
    return idx >= 0 ? idx + 1 : null;
  } catch { return null; }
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
