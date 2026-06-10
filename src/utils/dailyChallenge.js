// ── Seeded LCG RNG ───────────────────────────────────────────────────────────
function createRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

// ── Date helpers ─────────────────────────────────────────────────────────────
export function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todaySeed() {
  return parseInt(todayKey().replace(/-/g, ''));
}

// ── Era normalisation ─────────────────────────────────────────────────────────
export function normalizeEra(era) {
  if (!era) return null;
  return String(era).replace('-era', '');
}

// ── Conference lookup ─────────────────────────────────────────────────────────
const AFC_KEYWORDS = [
  'Patriots', 'Bills', 'Jets', 'Dolphins',
  'Ravens', 'Steelers', 'Browns', 'Bengals',
  'Texans', 'Titans', 'Jaguars', 'Colts', 'Oilers',
  'Raiders', 'Chiefs', 'Chargers', 'Broncos',
];
const NFC_KEYWORDS = [
  'Cowboys', 'Giants', 'Eagles', 'Redskins', 'Commanders', 'Football Team',
  'Bears', 'Lions', 'Packers', 'Vikings',
  'Falcons', 'Panthers', 'Saints', 'Buccaneers',
  'Rams', '49ers', 'Seahawks', 'Cardinals',
];

function getConference(teamName) {
  if (!teamName) return null;
  for (const kw of AFC_KEYWORDS) if (teamName.includes(kw)) return 'AFC';
  for (const kw of NFC_KEYWORDS) if (teamName.includes(kw)) return 'NFC';
  return null;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const ERAS      = ['1970s', '1980s', '1990s', '2000s', '2010s', '2020s'];
const POSITIONS = ['QB', 'RB', 'WR', 'TE', 'LB', 'CB', 'S'];

// Dynasty franchises — keyword matching handles cross-era city changes
const DYNASTY_TEAMS = [
  { label: 'San Francisco 49ers',  keyword: '49ers'    },
  { label: 'Dallas Cowboys',       keyword: 'Cowboys'  },
  { label: 'New England Patriots', keyword: 'Patriots' },
  { label: 'Pittsburgh Steelers',  keyword: 'Steelers' },
  { label: 'Kansas City Chiefs',   keyword: 'Chiefs'   },
  { label: 'Green Bay Packers',    keyword: 'Packers'  },
  { label: 'Denver Broncos',       keyword: 'Broncos'  },
  { label: 'Miami Dolphins',       keyword: 'Dolphins' },
  { label: 'New Orleans Saints',   keyword: 'Saints'   },
  { label: 'Indianapolis Colts',   keyword: 'Colts'    },
];

function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

// ── Rule generators ───────────────────────────────────────────────────────────

// At least N (4–6) players from a specific era — harder than before
function ruleEraMinimum(rng) {
  const era   = pick(ERAS, rng);
  const count = 4 + Math.floor(rng() * 3); // 4–6
  return { type: 'ERA_MINIMUM', era, count, label: `At least ${count} players from the ${era}` };
}

// A specific position must come from a specific era
function rulePositionEra(rng) {
  const position = pick(POSITIONS, rng);
  const era      = pick(ERAS, rng);
  return { type: 'POSITION_ERA', position, era, label: `${position} must be from the ${era}` };
}

// Players from at least N different eras
function ruleEraDiversity(rng) {
  const minEras = 3 + Math.floor(rng() * 2); // 3–4
  return { type: 'ERA_DIVERSITY', minEras, label: `Players from at least ${minEras} different eras` };
}

// At least 3 from era A AND 3 from era B — tighter than before
function ruleEraDoubleDip(rng) {
  const shuffled = [...ERAS].sort(() => rng() - 0.5);
  const [eraA, eraB] = shuffled;
  return {
    type: 'ERA_DOUBLE_DIP', eraA, eraB, countA: 3, countB: 3,
    label: `At least 3 from the ${eraA} AND 3 from the ${eraB}`,
  };
}

// No players from a specific era
function ruleEraExclusion(rng) {
  const era = pick(ERAS, rng);
  return { type: 'ERA_EXCLUSION', era, label: `No players from the ${era}` };
}

// At least 1 from 1970s or 1980s
function ruleClassicRepresented() {
  return { type: 'ERA_CLASSIC', label: 'At least 1 player from the 1970s or 1980s' };
}

// A key position must be rated at or above threshold
function ruleOvrPosition(rng) {
  const CONFIGS = [
    { position: 'QB', thresholds: [90, 92, 93, 94] },
    { position: 'RB', thresholds: [88, 90, 92]     },
    { position: 'WR', thresholds: [88, 90, 92]     },
    { position: 'TE', thresholds: [85, 87, 88, 90] },
  ];
  const cfg       = pick(CONFIGS, rng);
  const threshold = pick(cfg.thresholds, rng);
  return {
    type: 'OVR_MINIMUM_POSITION', position: cfg.position, threshold,
    label: `${cfg.position} must be rated ${threshold}+`,
  };
}

// A key position must be rated AT OR BELOW a ceiling (forces second-tier picks)
function ruleOvrMaxPosition(rng) {
  const CONFIGS = [
    { position: 'QB', ceilings: [87, 88, 89, 90] },
    { position: 'RB', ceilings: [87, 88, 89, 90] },
    { position: 'WR', ceilings: [90, 91, 92]     },
    { position: 'TE', ceilings: [87, 88, 89]     },
  ];
  const cfg     = pick(CONFIGS, rng);
  const ceiling = pick(cfg.ceilings, rng);
  return {
    type: 'OVR_MAXIMUM_POSITION', position: cfg.position, ceiling,
    label: `${cfg.position} must be rated ${ceiling} or below`,
  };
}

// At least N players from AFC or NFC teams — tighter count range
function ruleConferenceMinimum(rng) {
  const conference = rng() > 0.5 ? 'AFC' : 'NFC';
  const count      = 4 + Math.floor(rng() * 3); // 4–6
  return {
    type: 'CONFERENCE_MINIMUM', conference, count,
    label: `At least ${count} players from ${conference} teams`,
  };
}

// Squad-wide quality gate — higher bar than before
function ruleOvrFloor(rng) {
  const count     = 5 + Math.floor(rng() * 3); // 5–7
  const threshold = 90 + Math.floor(rng() * 4); // 90–93
  return {
    type: 'OVR_FLOOR', count, threshold,
    label: `At least ${count} players rated ${threshold}+`,
  };
}

// At least 2–3 players from a dynasty franchise (cross-era keyword match)
function ruleDynastyTeam(rng) {
  const dynasty = pick(DYNASTY_TEAMS, rng);
  const count   = rng() > 0.5 ? 3 : 2;
  return {
    type: 'DYNASTY_TEAM', team: dynasty.label, keyword: dynasty.keyword, count,
    label: `At least ${count} players from the ${dynasty.label}`,
  };
}

const GENERATORS = [
  ruleEraMinimum,
  rulePositionEra,
  ruleEraDiversity,
  ruleEraDoubleDip,
  ruleEraExclusion,
  ruleOvrPosition,
  ruleOvrMaxPosition,
  ruleConferenceMinimum,
  ruleOvrFloor,
  ruleDynastyTeam,
];

// ── Difficulty scoring → AVG_OVR_CAP ─────────────────────────────────────────
// More restrictive rules → higher (more lenient) avg cap so the challenge stays fair.
function computeDifficulty(rules) {
  let score = 0;
  for (const r of rules) {
    switch (r.type) {
      case 'ERA_EXCLUSION':         score += 2; break;
      case 'OVR_MAXIMUM_POSITION':  score += 2; break;
      case 'ERA_DOUBLE_DIP':        score += 1; break;
      case 'OVR_FLOOR':             score += r.threshold >= 92 ? 2 : 1; break;
      case 'DYNASTY_TEAM':          score += r.count >= 3 ? 2 : 1; break;
      case 'CONFERENCE_MINIMUM':    score += r.count >= 5 ? 1 : 0; break;
      case 'ERA_MINIMUM':           score += r.count >= 5 ? 1 : 0; break;
      default: break;
    }
  }
  return score;
}

// cap: 89 (easy day) → 92 (hardest day)
function buildAvgCap(rules) {
  const cap = Math.min(92, 89 + Math.min(computeDifficulty(rules), 3));
  return { type: 'AVG_OVR_CAP', cap, label: `Squad average OVR must be ${cap} or below` };
}

// ── Conflict detection ────────────────────────────────────────────────────────
function rulesConflict(rules) {
  // Same position required from two different eras
  const posEras = {};
  for (const r of rules) {
    if (r.type === 'POSITION_ERA') {
      if (posEras[r.position] && posEras[r.position] !== r.era) return true;
      posEras[r.position] = r.era;
    }
  }

  // Players required from an excluded era
  const excluded = rules.filter(r => r.type === 'ERA_EXCLUSION').map(r => r.era);
  for (const r of rules) {
    if (r.type === 'ERA_MINIMUM'    && excluded.includes(r.era))                                  return true;
    if (r.type === 'POSITION_ERA'   && excluded.includes(r.era))                                  return true;
    if (r.type === 'ERA_DOUBLE_DIP' && (excluded.includes(r.eraA) || excluded.includes(r.eraB))) return true;
  }

  // ERA_CLASSIC blocked by excluding both classic eras
  const classic = rules.find(r => r.type === 'ERA_CLASSIC');
  if (classic && excluded.includes('1970s') && excluded.includes('1980s')) return true;

  // POSITION_ERA + any OVR rule on the same position
  const posEraSet = new Set(rules.filter(r => r.type === 'POSITION_ERA').map(r => r.position));
  for (const r of rules) {
    if ((r.type === 'OVR_MINIMUM_POSITION' || r.type === 'OVR_MAXIMUM_POSITION') && posEraSet.has(r.position)) return true;
  }

  // OVR_MINIMUM_POSITION and OVR_MAXIMUM_POSITION on same position: min must not exceed max
  const posMin = {};
  const posMax = {};
  for (const r of rules) {
    if (r.type === 'OVR_MINIMUM_POSITION') posMin[r.position] = r.threshold;
    if (r.type === 'OVR_MAXIMUM_POSITION') posMax[r.position] = r.ceiling;
  }
  for (const pos of Object.keys(posMin)) {
    if (posMax[pos] !== undefined && posMin[pos] > posMax[pos]) return true;
  }

  // Two CONFERENCE_MINIMUM rules summing to > 12
  const confMins = rules.filter(r => r.type === 'CONFERENCE_MINIMUM');
  if (confMins.length >= 2 && confMins.reduce((s, r) => s + r.count, 0) > 12) return true;

  return false;
}

// ── Pinned / themed challenges ────────────────────────────────────────────────
// Hand-curated rules for specific dates. Each entry has an optional theme +
// subtitle shown in the UI, and exactly 5 rules (AVG_OVR_CAP is appended).
const PINNED_CHALLENGES = {
  '2026-06-10': {
    theme:    '⚽ World Cup Eve',
    subtitle: 'The 2026 FIFA World Cup kicks off tomorrow on American soil. Field the most iconic squad football has ever seen.',
    rules: [
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 93,
        label: 'QB must be rated 93+' },
      { type: 'ERA_DOUBLE_DIP', eraA: '2000s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 2000s AND 3 from the 2010s' },
      { type: 'OVR_MAXIMUM_POSITION', position: 'RB', ceiling: 90,
        label: 'RB must be rated 90 or below' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 5,
        label: 'At least 5 players from NFC teams' },
      { type: 'ERA_CLASSIC',
        label: 'At least 1 player from the 1970s or 1980s' },
    ],
  },
};

// ── Public API ────────────────────────────────────────────────────────────────

/** Returns today's challenge (deterministic from date — same for every user). */
export function getTodayChallenge(seedOverride) {
  const dateKey = todayKey();

  // Pinned challenges take priority (unless a seed is explicitly forced, e.g. preview)
  if (!seedOverride && PINNED_CHALLENGES[dateKey]) {
    const p     = PINNED_CHALLENGES[dateKey];
    const rules = [...p.rules, buildAvgCap(p.rules)];
    return { dateKey, seed: 0, rules, reward: 500, theme: p.theme, subtitle: p.subtitle };
  }

  const seed = seedOverride ?? todaySeed();
  const rng  = createRng(seed);

  let rules = [];
  for (let attempt = 0; attempt < 20; attempt++) {
    const rng2      = createRng(seed + attempt * 7919);
    const shuffled  = [...GENERATORS].sort(() => rng2() - 0.5);
    const candidate = shuffled.slice(0, 5).map(gen => gen(rng2));

    // Deduplicate by type (POSITION_ERA allowed once per position)
    const seen    = new Set();
    const deduped = candidate.filter(r => {
      const key = r.type === 'POSITION_ERA' ? `${r.type}-${r.position}` : r.type;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (deduped.length === 5 && !rulesConflict(deduped)) { rules = deduped; break; }
    if (attempt === 19) rules = deduped.slice(0, 4);
  }

  // Optionally add classic era requirement
  const hasClassicContext = rules.some(r =>
    (r.type === 'ERA_MINIMUM' && ['1970s','1980s'].includes(r.era)) ||
    r.type === 'ERA_CLASSIC'
  );
  if (!hasClassicContext && rng() > 0.5) {
    const classic = ruleClassicRepresented();
    if (!rulesConflict([...rules, classic])) {
      rules = [...rules.slice(0, 4), classic];
    }
  }

  // Always append difficulty-scaled average OVR cap as final rule
  const cap = buildAvgCap(rules);
  rules = [...rules, cap];

  return { dateKey, seed, rules, reward: 500 };
}

// ── Validation ────────────────────────────────────────────────────────────────

/**
 * Returns each rule enriched with `met` boolean and optional `progress` string.
 * roster: { slotId: player|null } — players must have _era, _team, positions, overall
 */
export function validateRules(roster, rules) {
  const players    = Object.values(roster).filter(Boolean);
  const totalSlots = Object.values(roster).length;

  return rules.map(rule => {
    switch (rule.type) {

      case 'ERA_MINIMUM': {
        const n = players.filter(p => normalizeEra(p._era) === rule.era).length;
        return { ...rule, met: n >= rule.count, progress: `${n}/${rule.count}` };
      }

      case 'POSITION_ERA': {
        const ok = players.some(
          p => p.positions?.[0] === rule.position && normalizeEra(p._era) === rule.era
        );
        return { ...rule, met: ok };
      }

      case 'ERA_DIVERSITY': {
        const eras = new Set(players.map(p => normalizeEra(p._era)).filter(Boolean));
        return { ...rule, met: eras.size >= rule.minEras, progress: `${eras.size}/${rule.minEras}` };
      }

      case 'ERA_DOUBLE_DIP': {
        const nA = players.filter(p => normalizeEra(p._era) === rule.eraA).length;
        const nB = players.filter(p => normalizeEra(p._era) === rule.eraB).length;
        return {
          ...rule,
          met: nA >= rule.countA && nB >= rule.countB,
          progress: `${rule.eraA}: ${nA}/${rule.countA} · ${rule.eraB}: ${nB}/${rule.countB}`,
        };
      }

      case 'ERA_EXCLUSION': {
        const bad = players.filter(p => normalizeEra(p._era) === rule.era).length;
        return { ...rule, met: bad === 0, progress: bad > 0 ? `${bad} found — remove them` : '✓ None' };
      }

      case 'ERA_CLASSIC': {
        const ok = players.some(p => ['1970s','1980s'].includes(normalizeEra(p._era)));
        return { ...rule, met: ok };
      }

      case 'OVR_MINIMUM_POSITION': {
        const ok = players.some(
          p => p.positions?.[0] === rule.position && p.overall >= rule.threshold
        );
        return { ...rule, met: ok };
      }

      case 'OVR_MAXIMUM_POSITION': {
        const pos = players.filter(p => p.positions?.[0] === rule.position);
        if (pos.length === 0) return { ...rule, met: true, progress: 'No pick yet' };
        const ok = pos.every(p => p.overall <= rule.ceiling);
        const over = pos.filter(p => p.overall > rule.ceiling).map(p => p.name).join(', ');
        return { ...rule, met: ok, progress: ok ? `✓` : `Over: ${over}` };
      }

      case 'CONFERENCE_MINIMUM': {
        const n = players.filter(p => getConference(p._team) === rule.conference).length;
        return { ...rule, met: n >= rule.count, progress: `${n}/${rule.count}` };
      }

      case 'OVR_FLOOR': {
        const n = players.filter(p => p.overall >= rule.threshold).length;
        return { ...rule, met: n >= rule.count, progress: `${n}/${rule.count}` };
      }

      case 'DYNASTY_TEAM': {
        const n = players.filter(p => p._team?.includes(rule.keyword)).length;
        return { ...rule, met: n >= rule.count, progress: `${n}/${rule.count}` };
      }

      case 'AVG_OVR_CAP': {
        if (players.length === 0) return { ...rule, met: true, progress: `— / target ≤ ${rule.cap}` };
        const avg        = players.reduce((s, p) => s + p.overall, 0) / players.length;
        const avgStr     = avg.toFixed(1);
        const isComplete = players.length === totalSlots;
        return {
          ...rule,
          met: isComplete ? avg <= rule.cap : true,
          progress: isComplete
            ? `Squad avg: ${avgStr} (max ${rule.cap})`
            : `Running avg: ${avgStr} → stay ≤ ${rule.cap}`,
        };
      }

      default:
        return { ...rule, met: false };
    }
  });
}

export function allRulesMet(roster, rules) {
  return validateRules(roster, rules).every(r => r.met);
}
