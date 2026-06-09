import { supabase } from './supabase.js';
import { getSavedTeams, clearSavedTeams } from './savedTeams.js';

const MIGRATED_KEY = '17-0:migrated-to-cloud';

/**
 * Migrates saved teams from localStorage to the cloud for a newly signed-up user.
 * - Reads localStorage teams
 * - Writes each to saved_teams table
 * - Only clears localStorage after ALL writes succeed
 * - Sets a flag so it never runs twice for the same user
 * - Silent — never throws, never blocks the UI
 */
export async function migrateLocalTeams(userId) {
  if (!supabase || !userId) return;

  // Don't migrate twice for the same user
  const migratedKey = `${MIGRATED_KEY}:${userId}`;
  if (localStorage.getItem(migratedKey)) return;

  const localTeams = getSavedTeams();
  if (localTeams.length === 0) {
    localStorage.setItem(migratedKey, '1');
    return;
  }

  try {
    // Map local team shape to cloud schema
    const rows = localTeams.map(t => ({
      user_id:        userId,
      saved_at:       t.savedAt ?? new Date().toISOString(),
      wins:           t.wins   ?? 0,
      losses:         t.losses ?? 0,
      ties:           t.ties   ?? 0,
      ovr:            t.ovr    ?? 0,
      mode:           t.mode   ?? 'casual',
      era_mode:       t.config?.eras ? eraKey(t.config.eras) : 'modern',
      made_playoffs:  t.madePlayoffs ?? false,
      won_super_bowl: t.wonSuperBowl ?? false,
      roster:         t.roster  ?? {},
      slots:          t.slots   ?? [],
      results:        t.results ?? null,
      config:         t.config  ?? null,
    }));

    // Insert in batches of 10 to stay under Supabase limits
    for (let i = 0; i < rows.length; i += 10) {
      const { error } = await supabase
        .from('saved_teams')
        .insert(rows.slice(i, i + 10));
      if (error) throw error;
    }

    // Only clear localStorage after all inserts succeed
    clearSavedTeams();
    localStorage.setItem(migratedKey, '1');
  } catch {
    // Silent — preserve local data if cloud write fails
  }
}

function eraKey(eras) {
  if (!eras || eras.length === 0) return 'modern';
  const allEras = ['2020s-era','2010s-era','2000s','1990s','1980s','1970s'];
  if (eras.length === allEras.length) return 'all-eras';
  if (eras.length === 1) return eras[0];
  return 'modern';
}
