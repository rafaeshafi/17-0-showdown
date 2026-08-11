import { supabase } from './supabase.js';
import { getTodayChallenge } from './dailyChallenge.js';
import { getUnitRatings, calculateChemistry, simulateGame } from './simulate.js';
import { SLOTS_CASUAL } from '../data/schemes.js';
import { getPlayersForSlot } from './playerPool.js';

// ── Seed helpers ──────────────────────────────────────────────────────────────
function hashStr(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return h;
}
function sf(n) { const x = Math.sin(n + 1) * 10000; return x - Math.floor(x); }

// Generate requirements for a match from its UUID
export function generateMatchRules(matchId) {
  const seed = hashStr(matchId);
  return getTodayChallenge(seed).rules;
}

// ── Matchmaking ───────────────────────────────────────────────────────────────

/** Add self to queue. Returns the inserted row or null on error. */
export async function joinQueue(userId, username) {
  if (!supabase) return null;
  // Upsert so re-joining is safe
  const { data, error } = await supabase
    .from('matchmaking_queue')
    .upsert({ user_id: userId, username }, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) { console.error('joinQueue', error); return null; }
  return data;
}

/** Remove self from queue. */
export async function leaveQueue(userId) {
  if (!supabase) return;
  await supabase.from('matchmaking_queue').delete().eq('user_id', userId);
}

/**
 * Look for a waiting opponent and, if found, create a match atomically.
 * Uses try_claim_match RPC (FOR UPDATE SKIP LOCKED) to prevent double-matches.
 * Returns { match, myNum } or null if no one waiting yet.
 */
export async function tryMatch(userId, username) {
  if (!supabase) return null;

  const matchId = crypto.randomUUID();
  const rules   = generateMatchRules(matchId);

  const { data, error } = await supabase.rpc('try_claim_match', {
    p_user_id:  userId,
    p_username: username,
    p_match_id: matchId,
    p_rules:    rules,
  });

  if (error) { console.error('tryMatch rpc', error); return null; }
  if (!data)  return null;

  // RPC returns { match: {...}, myNum: 1|2 }
  return { match: data.match, myNum: data.myNum };
}

// ── Match subscriptions ───────────────────────────────────────────────────────

/**
 * Subscribe to realtime updates for a specific match.
 * Returns the channel (call channel.unsubscribe() to clean up).
 */
export function subscribeMatch(matchId, onUpdate) {
  if (!supabase) return null;
  const channel = supabase
    .channel(`match-${matchId}`)
    .on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'online_matches',
      filter: `id=eq.${matchId}`,
    }, (payload) => onUpdate(payload.new))
    .subscribe();
  return channel;
}

/**
 * Poll for any active match involving userId (player1 or player2).
 * Wide 10-minute window so brief disconnects / slow clients don't miss their match.
 * Returns { match, myNum } or null.
 */
export async function pollForMatch(userId) {
  if (!supabase) return null;
  const { data } = await supabase
    .from('online_matches')
    .select('*')
    .or(`player1_id.eq.${userId},player2_id.eq.${userId}`)
    .in('status', ['drafting', 'waiting', 'simulating'])
    .gte('created_at', new Date(Date.now() - 600000).toISOString()) // last 10 min
    .order('created_at', { ascending: false })
    .limit(1);
  if (!data?.[0]) return null;
  const m = data[0];
  return { match: m, myNum: m.player1_id === userId ? 1 : 2 };
}

// ── Match actions ─────────────────────────────────────────────────────────────

/** Submit ready roster for player 1 or 2. */
export async function submitRoster(matchId, myNum, roster) {
  if (!supabase) return;
  const rosterField = myNum === 1 ? 'player1_roster' : 'player2_roster';
  const readyField  = myNum === 1 ? 'player1_ready'  : 'player2_ready';
  await supabase.from('online_matches').update({
    [rosterField]: roster,
    [readyField]:  true,
  }).eq('id', matchId);
}

/** Mark match as simulating once both rosters are in. */
export async function startSimulation(matchId) {
  if (!supabase) return;
  await supabase.from('online_matches').update({ status: 'simulating' }).eq('id', matchId);
}

/** Persist final result and award coins (called by whoever computes it first). */
export async function finalizeMatch(matchId, winnerId, loserId, seriesResults) {
  if (!supabase) return;
  // Guard: only update if not already complete
  const { data: row } = await supabase
    .from('online_matches').select('status').eq('id', matchId).single();
  if (row?.status === 'complete') return;

  await supabase.from('online_matches').update({
    status: 'complete', winner_id: winnerId, series_results: seriesResults,
  }).eq('id', matchId);

  await supabase.rpc('record_online_match_result', {
    p_winner_id: winnerId, p_loser_id: loserId,
    p_winner_coins: 300, p_loser_coins: 100,
  });
}

// ── H2H Series Simulation ─────────────────────────────────────────────────────

// Home schedule index 0–6: true = the "home team" (lower OVR) plays at home
const HOME_SCHEDULE = [true, true, false, false, true, false, true];

function avgOvr(roster) {
  const vals = Object.values(roster).filter(Boolean).map(p => p.overall || 0);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 70;
}

/**
 * Simulate one game.
 * p1IsHome = true → player1 gets home field (+2.5 advantage).
 * When p2 is home we flip perspectives and swap scores back.
 */
function h2hGame(roster1, roster2, seed, p1IsHome) {
  const u1 = getUnitRatings(roster1);
  const u2 = getUnitRatings(roster2);
  if (p1IsHome) {
    const chem = calculateChemistry(roster1).bonus;
    const g = simulateGame(u1, { ...u2, home: true }, chem, seed);
    return {
      score1: g.teamScore, score2: g.oppScore,
      passYds1: g.passYds,    rushYds1: g.rushYds,    tds1: g.tds,
      passYds2: g.oppPassYds, rushYds2: g.oppRushYds, tds2: g.oppTds,
      winner: g.result === 'W' ? 1 : g.result === 'L' ? 2 : 1,
    };
  } else {
    const chem2 = calculateChemistry(roster2).bonus;
    const g = simulateGame(u2, { ...u1, home: true }, chem2, seed);
    return {
      score1: g.oppScore,  score2: g.teamScore,
      passYds1: g.oppPassYds, rushYds1: g.oppRushYds, tds1: g.oppTds,
      passYds2: g.passYds,    rushYds2: g.rushYds,    tds2: g.tds,
      winner: g.result === 'W' ? 2 : g.result === 'L' ? 1 : 1,
    };
  }
}

/**
 * Simulate a best-of-7 series.
 * The lower-OVR team starts as the home team (like a lower seed in playoffs).
 * Returns { games[], wins1, wins2, seriesWinner: 1|2, avg1, avg2 }
 */
export function simulateSeries(roster1, roster2, matchId) {
  const seed0  = hashStr(matchId);
  const games  = [];
  let wins1 = 0, wins2 = 0;

  const avg1 = avgOvr(roster1);
  const avg2 = avgOvr(roster2);
  // Lower (or equal) OVR gets home field — if tied p1 gets it as the longer-waiting player
  const p1IsHomeTeam = avg1 <= avg2;

  for (let g = 0; g < 7 && wins1 < 4 && wins2 < 4; g++) {
    const p1IsHome = HOME_SCHEDULE[g] ? p1IsHomeTeam : !p1IsHomeTeam;
    const result = h2hGame(roster1, roster2, seed0 + g * 31337, p1IsHome);
    games.push({ gameNum: g + 1, ...result, homeIsP1: p1IsHome });
    if (result.winner === 1) wins1++;
    else wins2++;
  }

  return { games, wins1, wins2, seriesWinner: wins1 === 4 ? 1 : 2, avg1, avg2 };
}

// ── Single-game box score ──────────────────────────────────────────────────────
/**
 * Derive per-player stats for one game from its yardage totals.
 * Fully deterministic — same roster + gameTotals + gameNum = same box score.
 */
export function gameBoxScore(roster, { passYds, rushYds, tds }, gameNum) {
  const jit = (name, n) => 0.88 + sf(hashStr(name + gameNum) + n * 97) * 0.24;
  const box = [];

  for (const [slotId, player] of Object.entries(roster)) {
    if (!player) continue;
    const pos  = player.positions?.[0];
    const name = player.name;
    const t    = Math.max(0, Math.min(1, ((player.overall || 80) - 75) / 24));
    let stats  = null;

    switch (pos) {
      case 'QB': {
        const yds = Math.round(passYds * jit(name, 1));
        const att = Math.max(15, Math.round(passYds / 11));
        const cmp = Math.min(att, Math.round(att * (0.58 + t * 0.12) * jit(name, 2)));
        const td  = Math.max(0, Math.round(tds * 0.65 * jit(name, 3)));
        const int = Math.max(0, Math.round((2.5 - t * 2) * sf(hashStr(name + gameNum) + 4)));
        stats = { CMP: `${cmp}/${att}`, YDS: yds, TD: td, INT: int };
        break;
      }
      case 'RB': {
        const share = slotId === 'rb1' ? 0.62 : 0.38;
        const yds = Math.round(rushYds * share * jit(name, 1));
        const car = Math.max(1, Math.round(yds / (3.8 + t * 1.6)));
        const td  = Math.max(0, Math.round(tds * 0.25 * jit(name, 2)));
        stats = { CAR: car, YDS: yds, AVG: +(yds / car).toFixed(1), TD: td };
        break;
      }
      case 'WR': {
        const shareMap = { wr1: 0.27, wr2: 0.19, wr3: 0.13 };
        const yds = Math.round(passYds * (shareMap[slotId] ?? 0.15) * jit(name, 1));
        const rec = Math.max(0, Math.round(yds / (11 + t * 5) * jit(name, 2)));
        const td  = Math.max(0, sf(hashStr(name + gameNum) + 3) > 1 - tds * 0.18 ? 1 : 0);
        stats = { REC: rec, YDS: yds, TD: td };
        break;
      }
      case 'TE': {
        const yds = Math.round(passYds * 0.10 * jit(name, 1));
        const rec = Math.max(0, Math.round(yds / (10 + t * 4) * jit(name, 2)));
        const td  = Math.max(0, sf(hashStr(name + gameNum) + 3) > 1 - tds * 0.14 ? 1 : 0);
        stats = { REC: rec, YDS: yds, TD: td };
        break;
      }
      case 'DL': case 'LB': {
        stats = { TKL: Math.round(1 + sf(hashStr(name + gameNum) + 1) * 7),
                  SCK: +(Math.max(0, sf(hashStr(name + gameNum) + 2) * t * 2.5)).toFixed(1) };
        break;
      }
      case 'CB': case 'S': {
        stats = { TKL: Math.round(1 + sf(hashStr(name + gameNum) + 1) * 7),
                  INT: sf(hashStr(name + gameNum) + 2) > 0.87 ? 1 : 0 };
        break;
      }
      default: break;
    }

    if (stats) {
      box.push({ name, slotId, pos, overall: player.overall,
                 team: player.team, era: player._era || player.era, stats });
    }
  }
  return box;
}

// ── Forfeit ───────────────────────────────────────────────────────────────────

/**
 * A player forfeits — the other player is declared winner.
 * Safe to call multiple times (guards against double-write).
 */
export async function forfeitMatch(matchId, quitterId, match) {
  if (!supabase) return;
  const winnerId = match.player1_id === quitterId ? match.player2_id : match.player1_id;
  const { data: row } = await supabase
    .from('online_matches').select('status').eq('id', matchId).single();
  if (row?.status === 'complete' || row?.status === 'forfeited') return;
  await supabase.from('online_matches').update({
    status: 'forfeited', winner_id: winnerId,
  }).eq('id', matchId);
  try {
    await supabase.rpc('record_online_match_result', {
      p_winner_id: winnerId, p_loser_id: quitterId,
      p_winner_coins: 300, p_loser_coins: 50,
    });
  } catch (e) { console.warn('forfeit rpc', e); }
}

// ── Bot opponent ───────────────────────────────────────────────────────────────
const BOT_NAMES = ['RoboCoach','ChipBlitz','AutoDraft','GridironBot','CryptoKid'];

export function getBotName(seed) {
  return BOT_NAMES[Math.floor(sf(seed) * BOT_NAMES.length)] + ' 🤖';
}

// difficulty: 'easy' (75-85) | 'medium' (82-93) | 'hard' (89-99)
const DIFF_RANGE = { easy: [75,85], medium: [82,93], hard: [89,99] };

export function generateBotRoster(seed, difficulty = 'medium') {
  const [lo, hi] = DIFF_RANGE[difficulty] ?? DIFF_RANGE.medium;
  const roster = {};
  for (const slot of SLOTS_CASUAL) {
    const eligible = getPlayersForSlot(slot);
    const pool = eligible.filter(p => p.overall >= lo && p.overall <= hi);
    const src  = pool.length ? pool : eligible;
    const h    = hashStr(slot.id + seed);
    const player = src[Math.floor(sf(h) * src.length)];
    roster[slot.id] = { ...player, _era: player.era };
  }
  return roster;
}
