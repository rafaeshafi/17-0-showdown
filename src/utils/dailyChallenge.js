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

  // Total mandatory era slots must fit in casual roster (12) — prevents impossible challenges
  const eraMinSlots = {};
  for (const r of rules) {
    if (r.type === 'ERA_MINIMUM')   eraMinSlots[r.era]  = Math.max(eraMinSlots[r.era]  ?? 0, r.count);
    if (r.type === 'ERA_DOUBLE_DIP') {
      eraMinSlots[r.eraA] = Math.max(eraMinSlots[r.eraA] ?? 0, r.countA);
      eraMinSlots[r.eraB] = Math.max(eraMinSlots[r.eraB] ?? 0, r.countB);
    }
  }
  for (const r of rules) {
    if (r.type === 'POSITION_ERA' && !eraMinSlots[r.era]) eraMinSlots[r.era] = 1;
  }
  if (Object.values(eraMinSlots).reduce((s, n) => s + n, 0) > 12) return true;

  return false;
}

// ── Pinned / themed challenges ────────────────────────────────────────────────
// Hand-curated rules for specific dates. Each entry has an optional theme +
// subtitle shown in the UI, and exactly 5 rules (AVG_OVR_CAP is appended).
const PINNED_CHALLENGES = {
  '2026-08-02': {
    theme:    '📣 Legion of Boom',
    subtitle: "Richard Sherman. Earl Thomas. Kam Chancellor. Marshawn Lynch. For a few years in the 2010s the Seahawks fielded the loudest stadium and the meanest secondary in football — and buried Denver 43–8 to prove it. Load up on 2010s talent, bring a lockdown safety, leave the 1980s behind, and rep the NFC.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Seattle Seahawks', keyword: 'Seahawks', count: 3,
        label: 'At least 3 players from the Seahawks' },
      { type: 'ERA_MINIMUM', era: '2010s', count: 5,
        label: 'At least 5 players from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'S', threshold: 90,
        label: 'S must be rated 90+' },
      { type: 'ERA_EXCLUSION', era: '1980s',
        label: 'No players from the 1980s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-07-29': {
    theme:    '🔱 Purple Reign',
    subtitle: "Fran Tarkenton. Cris Carter. Randy Moss. Adrian Peterson. The Vikings have produced some of the most electrifying players in NFL history — and never won a Super Bowl. Four appearances, four losses. Build a squad rooted in the 1970s, load up on 1990s stars, bring an elite QB, and keep it NFC.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Minnesota Vikings', keyword: 'Vikings', count: 3,
        label: 'At least 3 players from the Vikings' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1970s', eraB: '1990s', countA: 3, countB: 3,
        label: 'At least 3 from the 1970s AND 3 from the 1990s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 91,
        label: 'QB must be rated 91+' },
      { type: 'ERA_EXCLUSION', era: '2020s',
        label: 'No players from the 2020s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-07-28': {
    theme:    '🏰 The Murder City',
    subtitle: "Ray Lewis. Ed Reed. Terrell Suggs. Joe Flacco. The Baltimore Ravens built the most feared defense in modern NFL history and won two Super Bowls — one with a ground-and-pound formula in 2001, one on a deep postseason run in 2013. Draft the 2000s and 2010s, bring a high-rated QB, and keep it AFC.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Baltimore Ravens', keyword: 'Ravens', count: 3,
        label: 'At least 3 players from the Ravens' },
      { type: 'ERA_DOUBLE_DIP', eraA: '2000s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 2000s AND 3 from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 91,
        label: 'QB must be rated 91+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-07-20': {
    theme:    '🏴‍☠️ Raider Nation',
    subtitle: "Ken Stabler. Bo Jackson. Marcus Allen. The Raiders have been outlaws, renegades, and champions across five decades. They won in Oakland, won in LA, and came back to Oakland. Pack the 1970s and 1980s, bring a gunslinging QB, ban the 2020s, and keep it AFC West.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Las Vegas Raiders', keyword: 'Raiders', count: 3,
        label: 'At least 3 players from the Raiders' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1970s', eraB: '1980s', countA: 3, countB: 3,
        label: 'At least 3 from the 1970s AND 3 from the 1980s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 91,
        label: 'QB must be rated 91+' },
      { type: 'ERA_EXCLUSION', era: '2020s',
        label: 'No players from the 2020s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-07-11': {
    theme:    '🦅 City of Brotherly Love',
    subtitle: "Randall Cunningham. Brian Dawkins. Donovan McNabb. The Eagles have had iconic players in every era — but the 2000s were their golden window before the Wentz and Hurts generations arrived. Rep the NFC East, bring a mobile QB, and leave the 1970s and 2020s behind.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Philadelphia Eagles', keyword: 'Eagles', count: 3,
        label: 'At least 3 players from the Philadelphia Eagles' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1990s', eraB: '2000s', countA: 3, countB: 3,
        label: 'At least 3 from the 1990s AND 3 from the 2000s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 91,
        label: 'QB must be rated 91+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-07-10': {
    theme:    '⚡ Arrowhead Thunder',
    subtitle: "Patrick Mahomes changed everything. But before him, the Chiefs had Len Dawson, Otis Taylor, and one of the AFL's founding dynasties. Load up on 2010s and 2020s firepower, bring an untouchable QB, leave the 1980s behind, and own the AFC West.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Kansas City Chiefs', keyword: 'Chiefs', count: 3,
        label: 'At least 3 players from the Kansas City Chiefs' },
      { type: 'ERA_DOUBLE_DIP', eraA: '2010s', eraB: '2020s', countA: 3, countB: 3,
        label: 'At least 3 from the 2010s AND 3 from the 2020s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 94,
        label: 'QB must be rated 94+' },
      { type: 'ERA_EXCLUSION', era: '1980s',
        label: 'No players from the 1980s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-07-08': {
    theme:    '🐻 Monsters of the Midway',
    subtitle: "The 1985 Chicago Bears weren't just a football team — they were a force of nature. Walter Payton. Mike Singletary. Richard Dent. A defense so ferocious they shut out opponents in the playoffs. Load up the 1980s, bring an elite running back, and keep the 2010s far away.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Chicago Bears', keyword: 'Bears', count: 3,
        label: 'At least 3 players from the Chicago Bears' },
      { type: 'ERA_MINIMUM', era: '1980s', count: 5,
        label: 'At least 5 players from the 1980s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'RB', threshold: 92,
        label: 'RB must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '2010s',
        label: 'No players from the 2010s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-07-04': {
    theme:    '🦅 Patriot Games',
    subtitle: "Happy Fourth of July. Six Super Bowls, two decades, the greatest QB of all time — no franchise ran the 2000s and 2010s like New England. Honor the dynasty: load up on Patriots, pack the 2000s and 2010s, bring a 94+ QB, and keep the AFC flying.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'New England Patriots', keyword: 'Patriots', count: 3,
        label: 'At least 3 players from the New England Patriots' },
      { type: 'ERA_DOUBLE_DIP', eraA: '2000s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 2000s AND 3 from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 94,
        label: 'QB must be rated 94+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-07-03': {
    theme:    '🎆 Red, White & Blitz',
    subtitle: "Independence Day weekend calls for an all-American squad. No single franchise — build the most patriotic roster imaginable: 2010s firepower, an elite modern QB, a dominant receiving core, and zero help from the 1970s. Stars and stripes, all the way.",
    rules: [
      { type: 'ERA_MINIMUM', era: '2010s', count: 6,
        label: 'At least 6 players from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 94,
        label: 'QB must be rated 94+' },
      { type: 'OVR_MINIMUM_POSITION', position: 'WR', threshold: 92,
        label: 'WR must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'OVR_FLOOR', count: 6, threshold: 91,
        label: 'At least 6 players rated 91+' },
    ],
  },
  '2026-07-01': {
    theme:    '🌉 West Coast Dynasty',
    subtitle: "Joe Montana. Jerry Rice. Steve Young. The 49ers' West Coast Offense redefined football in the 1980s and 1990s — five Super Bowls in fifteen years. Pack the roster across both dynasties, bring an elite QB, and leave the 1970s stone age behind.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'San Francisco 49ers', keyword: '49ers', count: 3,
        label: 'At least 3 players from the San Francisco 49ers' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1980s', eraB: '1990s', countA: 3, countB: 3,
        label: 'At least 3 from the 1980s AND 3 from the 1990s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 93,
        label: 'QB must be rated 93+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-30': {
    theme:    '🏙️ Empire State of Mind',
    subtitle: "Lawrence Taylor changed the linebacker position forever. Eli Manning beat the undefeated Patriots — twice. The Giants have had their moments in every era. Build around 1980s New York grit, ban the 2010s, bring a dominant LB, and rep the NFC.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'New York Giants', keyword: 'Giants', count: 3,
        label: 'At least 3 players from the New York Giants' },
      { type: 'ERA_MINIMUM', era: '1980s', count: 5,
        label: 'At least 5 players from the 1980s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'LB', threshold: 90,
        label: 'LB must be rated 90+' },
      { type: 'ERA_EXCLUSION', era: '2010s',
        label: 'No players from the 2010s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-29': {
    theme:    '🧀 Titletown',
    subtitle: "Brett Favre's gunslinger era. Aaron Rodgers' chess-match precision. The Packers have never stopped producing all-time QBs. Bridge the 1990s and 2010s dynasties, bring an elite signal-caller, leave the 1980s behind, and prove why Green Bay is Titletown.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Green Bay Packers', keyword: 'Packers', count: 3,
        label: 'At least 3 players from the Green Bay Packers' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1990s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 1990s AND 3 from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 94,
        label: 'QB must be rated 94+' },
      { type: 'ERA_EXCLUSION', era: '1980s',
        label: 'No players from the 1980s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-28': {
    theme:    '🤠 America\'s Team',
    subtitle: "Troy Aikman, Emmitt Smith, Michael Irvin — the 1990s Cowboys were unstoppable. But before them, Roger Staubach and the Doomsday Defense ruled the 1970s. Bridge both dynasties, ban the 2000s era, and show why Dallas is America's Team.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Dallas Cowboys', keyword: 'Cowboys', count: 3,
        label: 'At least 3 players from the Dallas Cowboys' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1970s', eraB: '1990s', countA: 3, countB: 3,
        label: 'At least 3 from the 1970s AND 3 from the 1990s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'RB', threshold: 90,
        label: 'RB must be rated 90+' },
      { type: 'ERA_EXCLUSION', era: '2000s',
        label: 'No players from the 2000s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-27': {
    theme:    '⚙️ Steel Curtain',
    subtitle: "Four Super Bowls in six years. The 1970s Steelers didn't just win — they redefined what a dominant defense could look like. Pack the roster with 1970s legends, bring a blue-chip QB, leave the 2020s kids at home, and fly the AFC black and gold.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Pittsburgh Steelers', keyword: 'Steelers', count: 3,
        label: 'At least 3 players from the Pittsburgh Steelers' },
      { type: 'ERA_MINIMUM', era: '1970s', count: 5,
        label: 'At least 5 players from the 1970s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 92,
        label: 'QB must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '2020s',
        label: 'No players from the 2020s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-06-24': {
    theme:    '🎷 Who Dat Nation',
    subtitle: "The 'Aints' days are long gone. In 2009, the Saints ended 43 years of drought and gave New Orleans its first Super Bowl. Leave the 1980s behind, pack the roster with 2000s firepower, bring an elite QB, and rep the NFC.",
    rules: [
      { type: 'DYNASTY_TEAM', team: 'New Orleans Saints', keyword: 'Saints', count: 3,
        label: 'At least 3 players from the New Orleans Saints' },
      { type: 'ERA_MINIMUM', era: '2000s', count: 5,
        label: 'At least 5 players from the 2000s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 92,
        label: 'QB must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '1980s',
        label: 'No players from the 1980s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-22': {
    theme:    '🏇 Colts Country',
    subtitle: 'Peyton Manning, Marvin Harrison, Edgerrin James — the early 2000s Colts were a high-powered machine unlike anything the AFC had seen. Pack your roster with 2000s stars, bring an all-time QB, and honor Indy\'s dynasty.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Indianapolis Colts', keyword: 'Colts', count: 3,
        label: 'At least 3 players from the Indianapolis Colts' },
      { type: 'ERA_MINIMUM', era: '2000s', count: 5,
        label: 'At least 5 players from the 2000s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 93,
        label: 'QB must be rated 93+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-06-21': {
    theme:    '🏔️ Mile High Magic',
    subtitle: 'From John Elway to Peyton Manning — the Broncos delivered two of the most iconic championship runs in NFL history. Bridge their golden decades, bring a transcendent QB, and lock in the AFC.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Denver Broncos', keyword: 'Broncos', count: 3,
        label: 'At least 3 players from the Denver Broncos' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1990s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 1990s AND 3 from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 92,
        label: 'QB must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-06-19': {
    theme:    '🐬 Perfect Season',
    subtitle: 'The 1972 Miami Dolphins are the only team in NFL history to finish a season undefeated and untied. Honor that legendary squad — load up on 1970s legends, bring elite rushing talent, and wave the AFC banner.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Miami Dolphins', keyword: 'Dolphins', count: 3,
        label: 'At least 3 players from the Miami Dolphins' },
      { type: 'ERA_MINIMUM', era: '1970s', count: 5,
        label: 'At least 5 players from the 1970s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'RB', threshold: 90,
        label: 'RB must be rated 90+' },
      { type: 'ERA_EXCLUSION', era: '2010s',
        label: 'No players from the 2010s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-06-17': {
    theme:    '⚡ Gold Rush',
    subtitle: 'Montana to Rice to Taylor — the 1980s 49ers set the standard for excellence. Pack your roster with 1980s stars, bring an elite wideout, and keep it classic NFC.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'San Francisco 49ers', keyword: '49ers', count: 3,
        label: 'At least 3 players from the San Francisco 49ers' },
      { type: 'ERA_MINIMUM', era: '1980s', count: 5,
        label: 'At least 5 players from the 1980s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'WR', threshold: 92,
        label: 'WR must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '2010s',
        label: 'No players from the 2010s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-16': {
    theme:    '🏆 Patriot Dynasty',
    subtitle: 'Two decades of AFC dominance. Stack stars from the Patriots\' golden eras, bring an elite QB, lock in the AFC, and leave the 1970s at home.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'New England Patriots', keyword: 'Patriots', count: 3,
        label: 'At least 3 players from the New England Patriots' },
      { type: 'ERA_DOUBLE_DIP', eraA: '2000s', eraB: '2010s', countA: 3, countB: 3,
        label: 'At least 3 from the 2000s AND 3 from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 93,
        label: 'QB must be rated 93+' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 6,
        label: 'At least 6 players from AFC teams' },
    ],
  },
  '2026-06-15': {
    theme:    '⭐ Dallas Dynasty',
    subtitle: 'The 1990s Cowboys were America\'s Team at their absolute peak. Load up on that era, bring elite receivers, and leave the modern era at home.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Dallas Cowboys', keyword: 'Cowboys', count: 3,
        label: 'At least 3 players from the Dallas Cowboys' },
      { type: 'ERA_MINIMUM', era: '1990s', count: 4,
        label: 'At least 4 players from the 1990s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'WR', threshold: 90,
        label: 'WR must be rated 90+' },
      { type: 'ERA_EXCLUSION', era: '2020s',
        label: 'No players from the 2020s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 6,
        label: 'At least 6 players from NFC teams' },
    ],
  },
  '2026-06-14': {
    theme:    '🟢 Frozen Tundra',
    subtitle: 'Lambeau Field has seen it all. Honor the Packers\' legacy across two golden eras — bring elite receivers, keep it NFC, and leave the 1970s at home.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Green Bay Packers', keyword: 'Packers', count: 3,
        label: 'At least 3 players from the Green Bay Packers' },
      { type: 'ERA_DOUBLE_DIP', eraA: '1980s', eraB: '2000s', countA: 3, countB: 3,
        label: 'At least 3 from the 1980s AND 3 from the 2000s' },
      { type: 'ERA_EXCLUSION', era: '1970s',
        label: 'No players from the 1970s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'WR', threshold: 92,
        label: 'WR must be rated 92+' },
      { type: 'CONFERENCE_MINIMUM', conference: 'NFC', count: 5,
        label: 'At least 5 players from NFC teams' },
    ],
  },
  '2026-06-12': {
    theme:    '👑 Kansas City Royalty',
    subtitle: 'The Chiefs have owned the AFC for years. Build a squad that honors their dynasty — elite QB, plenty of AFC muscle, and leave the 1990s in the past.',
    rules: [
      { type: 'DYNASTY_TEAM', team: 'Kansas City Chiefs', keyword: 'Chiefs', count: 3,
        label: 'At least 3 players from the Kansas City Chiefs' },
      { type: 'ERA_MINIMUM', era: '2010s', count: 4,
        label: 'At least 4 players from the 2010s' },
      { type: 'OVR_MINIMUM_POSITION', position: 'QB', threshold: 92,
        label: 'QB must be rated 92+' },
      { type: 'ERA_EXCLUSION', era: '1990s',
        label: 'No players from the 1990s' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 5,
        label: 'At least 5 players from AFC teams' },
    ],
  },
  '2026-06-11': {
    theme:    '🦾 Steel City Supremacy',
    subtitle: 'The 1970s Steelers were unmatched. Honor their dynasty — no 2010s ringers, and keep that QB humble.',
    rules: [
      { type: 'ERA_MINIMUM', era: '1970s', count: 4,
        label: 'At least 4 players from the 1970s' },
      { type: 'DYNASTY_TEAM', team: 'Pittsburgh Steelers', keyword: 'Steelers', count: 3,
        label: 'At least 3 players from the Pittsburgh Steelers' },
      { type: 'OVR_MAXIMUM_POSITION', position: 'QB', ceiling: 88,
        label: 'QB must be rated 88 or below' },
      { type: 'CONFERENCE_MINIMUM', conference: 'AFC', count: 5,
        label: 'At least 5 players from AFC teams' },
      { type: 'ERA_EXCLUSION', era: '2010s',
        label: 'No players from the 2010s' },
    ],
  },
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
