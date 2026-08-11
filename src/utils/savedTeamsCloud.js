import { supabase } from './supabase.js';
import { calculateTeamOverall, getSeasonNarrative } from './simulate.js';

const MAX_SAVED = 20;

/**
 * Fetches all saved teams for a user, sorted newest first.
 * Returns [] if not authed or on error.
 */
export async function getCloudSavedTeams(userId) {
  if (!supabase || !userId) return [];
  try {
    const { data } = await supabase
      .from('saved_teams')
      .select('*')
      .eq('user_id', userId)
      .order('saved_at', { ascending: false })
      .limit(MAX_SAVED);
    return data || [];
  } catch { return []; }
}

/**
 * Saves a team to the cloud.
 * Enforces max-20 by deleting the oldest if at the limit before inserting.
 * Returns the new row on success, null on error.
 */
export async function saveTeamCloud(userId, { roster, slots, results, config, playoffRun = null, name = '' }) {
  if (!supabase || !userId) return null;
  try {
    // Enforce 20-team limit: delete oldest if at cap
    const { data: existing } = await supabase
      .from('saved_teams')
      .select('id, saved_at')
      .eq('user_id', userId)
      .order('saved_at', { ascending: true });

    if (existing && existing.length >= MAX_SAVED) {
      const toDelete = existing.slice(0, existing.length - MAX_SAVED + 1).map(r => r.id);
      await supabase.from('saved_teams').delete().in('id', toDelete);
    }

    const wins   = results?.wins   ?? 0;
    const losses = results?.losses ?? 0;
    const ties   = results?.ties   ?? 0;

    const { data, error } = await supabase
      .from('saved_teams')
      .insert({
        user_id:        userId,
        wins,
        losses,
        ties,
        ovr:            calculateTeamOverall(roster),
        mode:           config?.mode ?? 'casual',
        era_mode:       eraSimMode(config?.eras),
        made_playoffs:  results?.playoffs?.madePlayoffs ?? false,
        won_super_bowl: results?.playoffs?.wonSuperBowl ?? false,
        roster,
        slots,
        results,
        config,
        name: name.trim() || null,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch { return null; }
}

/**
 * Renames a saved team. Empty name clears it back to the auto title.
 * Returns true on success, false on error.
 */
export async function renameTeamCloud(userId, teamId, name) {
  if (!supabase || !userId || !teamId) return false;
  try {
    const { error } = await supabase
      .from('saved_teams')
      .update({ name: name.trim() || null })
      .eq('id', teamId)
      .eq('user_id', userId);
    return !error;
  } catch { return false; }
}

/**
 * Deletes a saved team by id.
 * Returns true on success, false on error.
 */
export async function deleteTeamCloud(userId, teamId) {
  if (!supabase || !userId || !teamId) return false;
  try {
    const { error } = await supabase
      .from('saved_teams')
      .delete()
      .eq('id', teamId)
      .eq('user_id', userId);  // RLS double-check at app level too
    return !error;
  } catch { return false; }
}

/**
 * Returns the era key for a saved_teams row from an eras config object.
 * Mirror of the eraSimMode helper in Results.jsx.
 */
function eraSimMode(eras) {
  if (!eras || eras.length === 0) return 'modern';
  const allEras = ['2020s-era','2010s-era','2000s','1990s','1980s','1970s'];
  if (eras.length === allEras.length) return 'all-eras';
  if (eras.length === 1) return eras[0];
  return 'modern';
}
