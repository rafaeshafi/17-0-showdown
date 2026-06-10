import { supabase } from './supabase.js';

function getClient() { return supabase; }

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

/** Returns play counts grouped by day (last N days).
 *  Uses per-day COUNT queries so Supabase's max_rows cap never truncates results. */
export async function getPlaysHistory(days = 30) {
  const sb = getClient();
  if (!sb) return [];
  try {
    // Build one count query per day, all in parallel
    const dayOffsets = Array.from({ length: days }, (_, i) => days - 1 - i);
    const queries = dayOffsets.map(i => {
      const start = new Date(); start.setDate(start.getDate() - i); start.setHours(0, 0, 0, 0);
      const end   = new Date(); end.setDate(end.getDate() - i + 1); end.setHours(0, 0, 0, 0);
      return sb
        .from('plays')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', start.toISOString())
        .lt('created_at',  end.toISOString());
    });

    const results = await Promise.all(queries);

    return dayOffsets.map((i, idx) => {
      const d = new Date(); d.setDate(d.getDate() - i);
      return { date: d.toLocaleDateString('en-CA'), count: results[idx].count ?? 0 };
    });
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
 * Submit a leaderboard entry for an authenticated user.
 * Upserts on user_id — one entry per account.
 * Only updates if the new score is better (more wins, or same wins + higher OVR).
 *
 * Returns { ok: true } | { ok: true, unchanged: true } | { ok: false }
 */
export async function submitLeaderboardAuthed({ userId, username, wins, losses, ties, ovr, mode, eraMode, blind, madePlayoffs, wonSuperBowl }) {
  const sb = getClient();
  if (!sb || !userId) return { ok: false };
  try {
    const { data: existing } = await sb
      .from('leaderboard')
      .select('wins, ovr')
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      const isBetter = wins > existing.wins || (wins === existing.wins && ovr > existing.ovr);
      if (!isBetter) return { ok: true, unchanged: true };
    }

    const { error } = await sb.from('leaderboard').upsert({
      user_id: userId,
      username,
      wins, losses, ties, ovr, mode,
      era_mode: eraMode || 'modern',
      blind: blind ?? false,
      made_playoffs: madePlayoffs,
      won_super_bowl: wonSuperBowl,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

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
      .select('username, wins, losses, ties, ovr, mode, era_mode, blind, made_playoffs, won_super_bowl, updated_at, user_id')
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
 * Returns rank data for a profile page.
 * Fetches three key filter combinations in parallel.
 * Returns an array of { label, sublabel, rank } (rank is null if not on board).
 */
export async function getProfileRankings(username) {
  if (!username) return [];
  const [allAll, proAll, casualAll] = await Promise.all([
    getMyRank(username, 'all', 'all'),
    getMyRank(username, 'all', 'pro'),
    getMyRank(username, 'all', 'casual'),
  ]);
  return [
    { label: 'All Modes · All Eras', sublabel: 'All Time', rank: allAll },
    { label: 'Pro · All Eras',       sublabel: 'All Time', rank: proAll },
    { label: 'Casual · All Eras',    sublabel: 'All Time', rank: casualAll },
  ].filter(r => r.rank !== null);
}

// ── Daily Champs Challenge ────────────────────────────────────────────────────

function yesterdayKey(dateKey) {
  const d = new Date(dateKey + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/** Returns true if the signed-in user has already completed today's challenge. */
export async function hasTodayCompletion(userId, dateKey) {
  const sb = getClient();
  if (!sb || !userId) return false;
  try {
    const { data } = await sb
      .from('challenge_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('challenge_date', dateKey)
      .maybeSingle();
    return !!data;
  } catch { return false; }
}

/** Returns true if the user completed yesterday's challenge (streak check). */
export async function hasYesterdayCompletion(userId, dateKey) {
  const sb = getClient();
  if (!sb || !userId) return false;
  try {
    const { data } = await sb
      .from('challenge_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('challenge_date', yesterdayKey(dateKey))
      .maybeSingle();
    return !!data;
  } catch { return false; }
}

/**
 * Record a Daily Champs completion and award coins.
 * Doubles coins if the user also completed yesterday (streak bonus).
 * Idempotent — duplicate inserts (unique constraint error) are treated as ok.
 * Returns { ok, coins, streak }.
 */
export async function recordChallengeCompletion(userId, dateKey, coins = 500) {
  const sb = getClient();
  if (!sb || !userId) return { ok: false };
  try {
    const { error } = await sb
      .from('challenge_completions')
      .insert({ user_id: userId, challenge_date: dateKey });
    // Unique constraint violation = already completed — not an error
    if (error && !error.message?.includes('unique')) throw error;
    if (!error) {
      const streak = await hasYesterdayCompletion(userId, dateKey);
      const actualCoins = streak ? coins * 2 : coins;
      await sb.rpc('award_challenge_coins', { p_user_id: userId, p_coins: actualCoins });
      return { ok: true, coins: actualCoins, streak };
    }
    return { ok: true, coins: 0, streak: false };
  } catch { return { ok: false }; }
}

/**
 * Returns today's challenge champions (usernames only, ordered by completion time).
 * Performs a two-step query: completions → profiles.
 */
export async function getTodayChallengeCompletions() {
  const sb = getClient();
  if (!sb) return [];
  try {
    const d   = new Date();
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

    const { data: rows } = await sb
      .from('challenge_completions')
      .select('user_id, completed_at')
      .eq('challenge_date', key)
      .order('completed_at', { ascending: true });

    if (!rows || rows.length === 0) return [];

    const ids = [...new Set(rows.map(r => r.user_id))];
    const { data: profiles } = await sb
      .from('profiles')
      .select('id, username')
      .in('id', ids);

    const map = Object.fromEntries((profiles || []).map(p => [p.id, p.username]));
    return rows.map(r => ({ username: map[r.user_id] ?? '???' }));
  } catch { return []; }
}

// ─────────────────────────────────────────────────────────────────────────────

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
