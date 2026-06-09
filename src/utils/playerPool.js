/**
 * Flat searchable player pool built from all era squads.
 * Each entry: { name, positions, overall, era, decade, team, city, color, accent }
 */
import { NFL_SQUADS } from '../data/players.js';
import { NFL_SQUADS_1970s } from '../data/players-1970s.js';
import { NFL_SQUADS_1980s } from '../data/players-1980s.js';
import { NFL_SQUADS_1990s } from '../data/players-1990s.js';
import { NFL_SQUADS_2000s } from '../data/players-2000s.js';
import { NFL_SQUADS_2010s } from '../data/players-2010s.js';
import { NFL_SQUADS_2020s } from '../data/players-2020s.js';

function normalizeEra(era) {
  return String(era || '').replace('-era', '');
}

// Era-consolidated pools only (one squad per team per decade).
// Modern individual-year squads are excluded to avoid duplicate player entries.
const ERA_POOLS = [
  NFL_SQUADS_1970s,
  NFL_SQUADS_1980s,
  NFL_SQUADS_1990s,
  NFL_SQUADS_2000s,
  NFL_SQUADS_2010s,
  NFL_SQUADS_2020s,
];

let _cache = null;

export function getAllPlayers() {
  if (_cache) return _cache;

  const players = [];
  for (const pool of ERA_POOLS) {
    for (const squad of pool) {
      const era = normalizeEra(squad.era);
      for (const p of squad.players) {
        players.push({
          name:      p.name,
          positions: p.positions,
          overall:   p.overall,
          era,
          decade:    squad.decade,
          team:      squad.team,
          city:      squad.city,
          color:     squad.color,
          accent:    squad.accent,
        });
      }
    }
  }

  // Sort: best OVR first
  players.sort((a, b) => b.overall - a.overall);
  _cache = players;
  return players;
}

/** Players eligible for a given slot (by accepted positions array) */
export function getPlayersForSlot(slot) {
  return getAllPlayers().filter(p =>
    p.positions.some(pos => slot.accepts.includes(pos))
  );
}
