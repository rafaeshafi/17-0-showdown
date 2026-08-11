import { calculateTeamOverall, getSeasonNarrative } from './simulate.js';

const STORAGE_KEY = '17-0:saved-teams';
const MAX_SAVED   = 20;

function uid() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function getSavedTeams() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveTeam({ roster, slots, results, config, playoffRun = null, name = '' }) {
  const teams = getSavedTeams();
  const wins   = results?.wins   ?? 0;
  const losses = results?.losses ?? 0;
  const ties   = results?.ties   ?? 0;

  const entry = {
    id:           uid(),
    savedAt:      new Date().toISOString(),
    name:         name.trim() || null,
    wins,
    losses,
    ties,
    ovr:          calculateTeamOverall(roster),
    narrative:    getSeasonNarrative(wins, losses, ties),
    mode:         config?.mode ?? 'casual',
    madePlayoffs: results?.playoffs?.madePlayoffs ?? false,
    wonSuperBowl: results?.playoffs?.wonSuperBowl ?? false,
    roster,
    slots,
    results,
    config,
    playoffRun,   // interactive playoff round results (null if saved from Results screen)
  };

  const updated = [entry, ...teams].slice(0, MAX_SAVED);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return entry;
}

/** Renames a saved team. Empty name clears it back to the auto title. */
export function renameSavedTeam(id, name) {
  const updated = getSavedTeams().map(t =>
    t.id === id ? { ...t, name: name.trim() || null } : t
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function deleteSavedTeam(id) {
  const updated = getSavedTeams().filter(t => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function clearSavedTeams() {
  localStorage.removeItem(STORAGE_KEY);
}
