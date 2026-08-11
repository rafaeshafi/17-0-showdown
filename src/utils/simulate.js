// ── Seeded pseudo-random ──────────────────────────────────────────────────────
function seeded(seed) {
  let s = seed ^ 0xdeadbeef;
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
  return ((s ^ (s >>> 16)) >>> 0) / 0xffffffff;
}

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Sacks are always in 0.5 increments (NFL official stat convention)
function roundToHalf(n) { return Math.round(n * 2) / 2; }

// ── Positional-weighted team overall ─────────────────────────────────────────
const SLOT_WEIGHTS = {
  qb:3.0,rb1:1.3,rb2:0.9,wr1:1.5,wr2:1.2,wr3:1.0,te:1.0,
  ol1:1.0,ol2:0.9,ol3:1.0,ol4:0.9,ol5:1.0,
  edge1:1.7,edge2:1.4,dl1:1.3,dl2:1.1,
  lb1:1.1,lb2:0.9,lb3:0.8,
  cb1:1.3,cb2:1.1,s:1.0,fs:1.0,ss:0.9,k:0.4,
};

export function calculateTeamOverall(roster) {
  let score = 0, weight = 0;
  for (const [id, p] of Object.entries(roster)) {
    if (!p) continue;
    const w = SLOT_WEIGHTS[id] || 1.0;
    score += p.overall * w; weight += w;
  }
  return weight > 0 ? Math.round(score / weight) : 70;
}

// ── Unit ratings ──────────────────────────────────────────────────────────────
export function getUnitRatings(roster) {
  const get = (id) => roster[id]?.overall ?? 70;
  const avg = (...ids) => {
    const vals = ids.map(id => roster[id]?.overall).filter(v => v != null);
    return vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : 70;
  };
  const qb=get('qb'),wr=avg('wr1','wr2','wr3'),te=get('te'),
        rb=avg('rb1','rb2'),ol=avg('ol1','ol2','ol3','ol4','ol5'),
        edge=avg('edge1','edge2'),dl=avg('dl1','dl2'),
        lb=avg('lb1','lb2','lb3'),cb=avg('cb1','cb2'),s=avg('s','fs','ss');
  return {
    passOff:qb*0.42+wr*0.26+te*0.09+ol*0.14+rb*0.09,
    rushOff:rb*0.44+ol*0.36+qb*0.10+te*0.05+wr*0.05,
    passDef:cb*0.34+s*0.19+edge*0.28+dl*0.10+lb*0.09,
    rushDef:dl*0.33+lb*0.30+edge*0.22+s*0.08+cb*0.07,
    qb,wr,te,rb,ol,edge,dl,lb,cb,s,
  };
}

// ── Chemistry ─────────────────────────────────────────────────────────────────
export function calculateChemistry(roster) {
  let bonus=0; const notes=[];
  const get=(id)=>roster[id]?.overall??0;

  const years={};
  for (const p of Object.values(roster).filter(Boolean))
    if (p._year) years[p._year]=(years[p._year]||0)+1;
  const maxSameYear=Math.max(0,...Object.values(years));
  if (maxSameYear>=5)      {bonus+=4.0;notes.push('Dynasty Core +4');}
  else if (maxSameYear>=3) {bonus+=2.0;notes.push('Era Cohesion +2');}
  else if (maxSameYear>=2) {bonus+=0.8;}

  const qb=get('qb'),wr1=get('wr1'),wr2=get('wr2'),te=get('te');
  if (qb>=93&&(wr1>=91||wr2>=91))      {bonus+=3.0;notes.push('Elite QB–WR Combo +3');}
  else if (qb>=88&&(wr1>=88||wr2>=88)) {bonus+=1.5;notes.push('QB–WR Synergy +1.5');}
  if (qb>=90&&te>=90) {bonus+=2.0;notes.push('QB–TE Connection +2');}

  const edge1=get('edge1'),dl1=get('dl1');
  if (edge1>=92&&dl1>=88)      {bonus+=2.5;notes.push('Pass Rush Tandem +2.5');}
  else if (edge1>=87&&dl1>=85) {bonus+=1.0;}

  const rb=get('rb1');
  const olVals=['ol1','ol2','ol3','ol4','ol5'].map(id=>get(id)).filter(v=>v>0);
  const olAvg=olVals.length?olVals.reduce((a,b)=>a+b,0)/olVals.length:70;
  if (rb>=92&&olAvg>=88) {bonus+=2.0;notes.push('Elite Ground Game +2');}

  const filled=Object.values(roster).filter(Boolean).length;
  if (filled>=22)      {bonus+=2.0;notes.push('Full Depth +2');}
  else if (filled>=15) {bonus+=1.0;}

  return {bonus:Math.min(bonus,10),notes};
}

// ── Era opponent pools ────────────────────────────────────────────────────────
// Each pool uses era-accurate relative ratings. 1970s: run-heavy, low-pass.
// Stats stay on the same scale as the modern pool so simulateGame math is correct.
const OPPONENT_POOL_1970s=[
  {name:'Miami Dolphins',         passOff:75,rushOff:88,passDef:81,rushDef:86},
  {name:'Pittsburgh Steelers',    passOff:74,rushOff:87,passDef:88,rushDef:87},
  {name:'Dallas Cowboys',         passOff:79,rushOff:85,passDef:84,rushDef:85},
  {name:'Oakland Raiders',        passOff:78,rushOff:83,passDef:82,rushDef:83},
  {name:'Minnesota Vikings',      passOff:75,rushOff:82,passDef:84,rushDef:83},
  {name:'Los Angeles Rams',       passOff:76,rushOff:82,passDef:83,rushDef:82},
  {name:'Denver Broncos',         passOff:70,rushOff:79,passDef:80,rushDef:81},
  {name:'Washington Redskins',    passOff:74,rushOff:82,passDef:79,rushDef:80},
  {name:'Kansas City Chiefs',     passOff:72,rushOff:80,passDef:78,rushDef:80},
  {name:'Baltimore Colts',        passOff:75,rushOff:80,passDef:80,rushDef:80},
  {name:'Buffalo Bills',          passOff:70,rushOff:83,passDef:74,rushDef:78},
  {name:'San Francisco 49ers',    passOff:72,rushOff:78,passDef:76,rushDef:77},
  {name:'Cleveland Browns',       passOff:72,rushOff:79,passDef:75,rushDef:77},
  {name:'Cincinnati Bengals',     passOff:72,rushOff:78,passDef:74,rushDef:76},
  {name:'Houston Oilers',         passOff:71,rushOff:78,passDef:73,rushDef:75},
  {name:'New England Patriots',   passOff:70,rushOff:76,passDef:74,rushDef:75},
  {name:'San Diego Chargers',     passOff:72,rushOff:77,passDef:73,rushDef:74},
  {name:'New York Jets',          passOff:71,rushOff:78,passDef:73,rushDef:74},
  {name:'Green Bay Packers',      passOff:71,rushOff:78,passDef:74,rushDef:75},
  {name:'Detroit Lions',          passOff:70,rushOff:77,passDef:73,rushDef:74},
  {name:'Chicago Bears',          passOff:70,rushOff:78,passDef:75,rushDef:76},
  {name:'New York Giants',        passOff:70,rushOff:77,passDef:74,rushDef:76},
  {name:'Philadelphia Eagles',    passOff:69,rushOff:76,passDef:73,rushDef:74},
  {name:'Atlanta Falcons',        passOff:69,rushOff:75,passDef:72,rushDef:73},
  {name:'St. Louis Cardinals',    passOff:71,rushOff:76,passDef:74,rushDef:75},
  {name:'New Orleans Saints',     passOff:68,rushOff:73,passDef:70,rushDef:71},
  {name:'Seattle Seahawks',       passOff:69,rushOff:75,passDef:72,rushDef:73},
  {name:'Tampa Bay Buccaneers',   passOff:64,rushOff:70,passDef:67,rushDef:68},
];

const OPPONENT_POOL_1980s=[
  {name:'San Francisco 49ers',    passOff:88,rushOff:79,passDef:84,rushDef:81},
  {name:'Chicago Bears',          passOff:78,rushOff:85,passDef:92,rushDef:88},
  {name:'New York Giants',        passOff:79,rushOff:84,passDef:88,rushDef:86},
  {name:'Miami Dolphins',         passOff:88,rushOff:74,passDef:80,rushDef:78},
  {name:'Los Angeles Raiders',    passOff:82,rushOff:82,passDef:84,rushDef:83},
  {name:'Washington Redskins',    passOff:82,rushOff:82,passDef:82,rushDef:82},
  {name:'Dallas Cowboys',         passOff:80,rushOff:81,passDef:82,rushDef:81},
  {name:'Denver Broncos',         passOff:80,rushOff:79,passDef:82,rushDef:81},
  {name:'San Diego Chargers',     passOff:85,rushOff:74,passDef:75,rushDef:73},
  {name:'Cincinnati Bengals',     passOff:80,rushOff:79,passDef:77,rushDef:78},
  {name:'Buffalo Bills',          passOff:78,rushOff:80,passDef:79,rushDef:79},
  {name:'Pittsburgh Steelers',    passOff:76,rushOff:82,passDef:83,rushDef:83},
  {name:'Cleveland Browns',       passOff:78,rushOff:80,passDef:79,rushDef:78},
  {name:'Kansas City Chiefs',     passOff:74,rushOff:80,passDef:77,rushDef:78},
  {name:'Los Angeles Rams',       passOff:78,rushOff:79,passDef:78,rushDef:79},
  {name:'Minnesota Vikings',      passOff:76,rushOff:79,passDef:77,rushDef:78},
  {name:'Seattle Seahawks',       passOff:75,rushOff:80,passDef:79,rushDef:80},
  {name:'New England Patriots',   passOff:76,rushOff:78,passDef:78,rushDef:77},
  {name:'Philadelphia Eagles',    passOff:77,rushOff:77,passDef:80,rushDef:79},
  {name:'New York Jets',          passOff:76,rushOff:77,passDef:76,rushDef:77},
  {name:'Houston Oilers',         passOff:77,rushOff:78,passDef:76,rushDef:77},
  {name:'New Orleans Saints',     passOff:74,rushOff:76,passDef:75,rushDef:76},
  {name:'Green Bay Packers',      passOff:74,rushOff:77,passDef:75,rushDef:76},
  {name:'Oakland Raiders',        passOff:75,rushOff:80,passDef:78,rushDef:79},
  {name:'Atlanta Falcons',        passOff:74,rushOff:75,passDef:74,rushDef:74},
  {name:'Indianapolis Colts',     passOff:73,rushOff:76,passDef:73,rushDef:74},
  {name:'Tampa Bay Buccaneers',   passOff:71,rushOff:74,passDef:74,rushDef:74},
  {name:'Detroit Lions',          passOff:73,rushOff:75,passDef:73,rushDef:73},
];

const OPPONENT_POOL_1990s=[
  {name:'Dallas Cowboys',         passOff:86,rushOff:85,passDef:82,rushDef:83},
  {name:'San Francisco 49ers',    passOff:90,rushOff:80,passDef:84,rushDef:80},
  {name:'Green Bay Packers',      passOff:86,rushOff:79,passDef:82,rushDef:80},
  {name:'Pittsburgh Steelers',    passOff:79,rushOff:83,passDef:86,rushDef:84},
  {name:'Denver Broncos',         passOff:85,rushOff:83,passDef:81,rushDef:80},
  {name:'Kansas City Chiefs',     passOff:82,rushOff:83,passDef:82,rushDef:82},
  {name:'Buffalo Bills',          passOff:84,rushOff:82,passDef:82,rushDef:83},
  {name:'Minnesota Vikings',      passOff:84,rushOff:79,passDef:78,rushDef:79},
  {name:'Tampa Bay Buccaneers',   passOff:77,rushOff:79,passDef:87,rushDef:83},
  {name:'New England Patriots',   passOff:81,rushOff:82,passDef:83,rushDef:81},
  {name:'Miami Dolphins',         passOff:86,rushOff:74,passDef:79,rushDef:77},
  {name:'Oakland Raiders',        passOff:79,rushOff:80,passDef:79,rushDef:79},
  {name:'Baltimore Ravens',       passOff:74,rushOff:80,passDef:83,rushDef:82},
  {name:'Washington Redskins',    passOff:79,rushOff:80,passDef:79,rushDef:79},
  {name:'Philadelphia Eagles',    passOff:81,rushOff:79,passDef:82,rushDef:79},
  {name:'Houston Oilers',         passOff:82,rushOff:78,passDef:78,rushDef:77},
  {name:'Indianapolis Colts',     passOff:80,rushOff:82,passDef:77,rushDef:78},
  {name:'Jacksonville Jaguars',   passOff:80,rushOff:80,passDef:77,rushDef:77},
  {name:'Carolina Panthers',      passOff:76,rushOff:77,passDef:79,rushDef:79},
  {name:'New York Giants',        passOff:77,rushOff:81,passDef:80,rushDef:79},
  {name:'San Diego Chargers',     passOff:79,rushOff:80,passDef:77,rushDef:78},
  {name:'New York Jets',          passOff:77,rushOff:78,passDef:75,rushDef:76},
  {name:'Seattle Seahawks',       passOff:78,rushOff:80,passDef:78,rushDef:78},
  {name:'Atlanta Falcons',        passOff:78,rushOff:78,passDef:76,rushDef:76},
  {name:'New Orleans Saints',     passOff:77,rushOff:77,passDef:76,rushDef:75},
  {name:'Arizona Cardinals',      passOff:75,rushOff:74,passDef:74,rushDef:74},
  {name:'Cleveland Browns',       passOff:74,rushOff:77,passDef:74,rushDef:75},
  {name:'Cincinnati Bengals',     passOff:77,rushOff:76,passDef:74,rushDef:75},
  {name:'Los Angeles Rams',       passOff:74,rushOff:76,passDef:74,rushDef:75},
  {name:'Detroit Lions',          passOff:78,rushOff:80,passDef:73,rushDef:73},
];

const OPPONENT_POOL_2000s=[
  {name:'New England Patriots',   passOff:88,rushOff:83,passDef:91,rushDef:88},
  {name:'Indianapolis Colts',     passOff:95,rushOff:84,passDef:80,rushDef:80},
  {name:'Pittsburgh Steelers',    passOff:82,rushOff:86,passDef:88,rushDef:87},
  {name:'Philadelphia Eagles',    passOff:86,rushOff:84,passDef:84,rushDef:84},
  {name:'St. Louis Rams',         passOff:93,rushOff:84,passDef:79,rushDef:77},
  {name:'Baltimore Ravens',       passOff:79,rushOff:88,passDef:86,rushDef:87},
  {name:'Kansas City Chiefs',     passOff:87,rushOff:87,passDef:79,rushDef:79},
  {name:'Tampa Bay Buccaneers',   passOff:79,rushOff:76,passDef:88,rushDef:84},
  {name:'Seattle Seahawks',       passOff:84,rushOff:90,passDef:82,rushDef:80},
  {name:'San Diego Chargers',     passOff:87,rushOff:90,passDef:80,rushDef:81},
  {name:'Minnesota Vikings',      passOff:87,rushOff:78,passDef:78,rushDef:78},
  {name:'Dallas Cowboys',         passOff:84,rushOff:82,passDef:80,rushDef:81},
  {name:'New York Giants',        passOff:81,rushOff:83,passDef:83,rushDef:82},
  {name:'Denver Broncos',         passOff:82,rushOff:86,passDef:84,rushDef:83},
  {name:'Green Bay Packers',      passOff:85,rushOff:78,passDef:80,rushDef:79},
  {name:'Carolina Panthers',      passOff:80,rushOff:81,passDef:84,rushDef:81},
  {name:'Cincinnati Bengals',     passOff:84,rushOff:78,passDef:78,rushDef:78},
  {name:'Atlanta Falcons',        passOff:82,rushOff:83,passDef:77,rushDef:77},
  {name:'Oakland Raiders',        passOff:84,rushOff:80,passDef:80,rushDef:79},
  {name:'Tennessee Titans',       passOff:80,rushOff:84,passDef:79,rushDef:82},
  {name:'Jacksonville Jaguars',   passOff:82,rushOff:84,passDef:80,rushDef:79},
  {name:'Chicago Bears',          passOff:75,rushOff:81,passDef:82,rushDef:85},
  {name:'San Francisco 49ers',    passOff:80,rushOff:82,passDef:79,rushDef:78},
  {name:'New Orleans Saints',     passOff:84,rushOff:79,passDef:77,rushDef:77},
  {name:'Washington Redskins',    passOff:78,rushOff:82,passDef:78,rushDef:79},
  {name:'Miami Dolphins',         passOff:78,rushOff:76,passDef:78,rushDef:76},
  {name:'Arizona Cardinals',      passOff:82,rushOff:77,passDef:75,rushDef:75},
  {name:'New York Jets',          passOff:80,rushOff:79,passDef:78,rushDef:78},
  {name:'Cleveland Browns',       passOff:73,rushOff:76,passDef:74,rushDef:75},
  {name:'Buffalo Bills',          passOff:74,rushOff:79,passDef:77,rushDef:78},
  {name:'Houston Texans',         passOff:78,rushOff:77,passDef:76,rushDef:76},
  {name:'Detroit Lions',          passOff:76,rushOff:74,passDef:71,rushDef:71},
];

const OPPONENT_POOL_MAP={
  '1970s':    OPPONENT_POOL_1970s,
  '1980s':    OPPONENT_POOL_1980s,
  '1990s':    OPPONENT_POOL_1990s,
  '2000s':    OPPONENT_POOL_2000s,
  // Era-consolidated 2010s/2020s use the modern pool for historically accurate scheduling
  '2010s-era': null, // resolved to OPPONENT_POOL at call site (avoids forward ref)
  '2020s-era': null,
};

// ── Opponent pool (2010s–2020s modern) ────────────────────────────────────────
const OPPONENT_POOL=[
  {name:'New England Patriots',  passOff:83,rushOff:85,passDef:92,rushDef:89},
  {name:'Buffalo Bills',         passOff:92,rushOff:81,passDef:86,rushDef:84},
  {name:'Miami Dolphins',        passOff:89,rushOff:77,passDef:78,rushDef:79},
  {name:'New York Jets',         passOff:79,rushOff:80,passDef:81,rushDef:83},
  {name:'Baltimore Ravens',      passOff:83,rushOff:90,passDef:85,rushDef:89},
  {name:'Pittsburgh Steelers',   passOff:81,rushOff:84,passDef:89,rushDef:87},
  {name:'Cleveland Browns',      passOff:80,rushOff:84,passDef:82,rushDef:85},
  {name:'Cincinnati Bengals',    passOff:88,rushOff:79,passDef:80,rushDef:81},
  {name:'Houston Texans',        passOff:84,rushOff:81,passDef:79,rushDef:80},
  {name:'Indianapolis Colts',    passOff:81,rushOff:85,passDef:81,rushDef:83},
  {name:'Tennessee Titans',      passOff:79,rushOff:86,passDef:80,rushDef:84},
  {name:'Jacksonville Jaguars',  passOff:81,rushOff:82,passDef:78,rushDef:79},
  {name:'Kansas City Chiefs',    passOff:94,rushOff:86,passDef:84,rushDef:86},
  {name:'Las Vegas Raiders',     passOff:80,rushOff:81,passDef:79,rushDef:80},
  {name:'Los Angeles Chargers',  passOff:86,rushOff:79,passDef:82,rushDef:80},
  {name:'Denver Broncos',        passOff:79,rushOff:82,passDef:86,rushDef:84},
  {name:'Dallas Cowboys',        passOff:86,rushOff:84,passDef:82,rushDef:85},
  {name:'Philadelphia Eagles',   passOff:85,rushOff:88,passDef:84,rushDef:87},
  {name:'New York Giants',       passOff:78,rushOff:81,passDef:79,rushDef:80},
  {name:'Washington Commanders', passOff:80,rushOff:83,passDef:80,rushDef:82},
  {name:'Green Bay Packers',     passOff:87,rushOff:79,passDef:81,rushDef:82},
  {name:'Minnesota Vikings',     passOff:86,rushOff:80,passDef:79,rushDef:79},
  {name:'Chicago Bears',         passOff:77,rushOff:82,passDef:80,rushDef:85},
  {name:'Detroit Lions',         passOff:89,rushOff:83,passDef:75,rushDef:77},
  {name:'Tampa Bay Buccaneers',  passOff:84,rushOff:78,passDef:82,rushDef:82},
  {name:'New Orleans Saints',    passOff:82,rushOff:83,passDef:81,rushDef:84},
  {name:'Atlanta Falcons',       passOff:82,rushOff:83,passDef:78,rushDef:80},
  {name:'Carolina Panthers',     passOff:77,rushOff:79,passDef:77,rushDef:78},
  {name:'San Francisco 49ers',   passOff:89,rushOff:93,passDef:88,rushDef:90},
  {name:'Seattle Seahawks',      passOff:82,rushOff:86,passDef:83,rushDef:81},
  {name:'Los Angeles Rams',      passOff:84,rushOff:80,passDef:80,rushDef:81},
  {name:'Arizona Cardinals',     passOff:80,rushOff:79,passDef:77,rushDef:78},
];

// Era-consolidated modes let players draft decade-best rosters, so opponents
// get a defensive boost to compensate and keep scores challenging.
const ERA_DEFENSE_BOOST = {
  '1970s': 12, '1980s': 9, '1990s': 7, '2000s': 5,
  '2010s-era': 3, '2020s-era': 2,
};

// Unique 17-game schedule per run via seeded Fisher-Yates shuffle
export function generateSchedule(seed, eraMode='modern') {
  // 2010s-era / 2020s-era use the modern pool (null sentinel above)
  const basePool = OPPONENT_POOL_MAP[eraMode] || OPPONENT_POOL;
  const boost = ERA_DEFENSE_BOOST[eraMode] || 0;
  const pool = boost > 0
    ? basePool.map(o => ({
        ...o,
        passDef: Math.min(97, o.passDef + boost),
        rushDef: Math.min(97, o.rushDef + boost),
        passOff: Math.min(97, o.passOff + Math.round(boost * 0.5)),
        rushOff: Math.min(97, o.rushOff + Math.round(boost * 0.5)),
      }))
    : [...basePool];
  for (let i=pool.length-1;i>0;i--) {
    const j=Math.floor(seeded(seed+i*97)*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  const chosen=pool.slice(0,17);
  const weeks=[1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18];
  const homeSet=new Set();
  // Use a separate counter so the seed changes on EVERY iteration, not just on successful inserts.
  // Without this, a duplicate produces the same seed → same duplicate → infinite loop.
  let attempt=0;
  while (homeSet.size<9) homeSet.add(Math.floor(seeded(seed+(++attempt)*371+50000)*17));
  return chosen.map((opp,i)=>({
    week:weeks[i],opponent:opp.name,home:homeSet.has(i),
    passOff:opp.passOff,rushOff:opp.rushOff,passDef:opp.passDef,rushDef:opp.rushDef,
  }));
}

// ── Playoff pools (escalating difficulty) ─────────────────────────────────────
const PLAYOFF_POOLS={
  wildcard:[
    {name:'Seattle Seahawks',    passOff:82,rushOff:86,passDef:83,rushDef:81},
    {name:'Detroit Lions',       passOff:89,rushOff:83,passDef:75,rushDef:77},
    {name:'Minnesota Vikings',   passOff:86,rushOff:80,passDef:79,rushDef:79},
    {name:'Cincinnati Bengals',  passOff:88,rushOff:79,passDef:80,rushDef:81},
    {name:'Green Bay Packers',   passOff:87,rushOff:79,passDef:81,rushDef:82},
    {name:'Dallas Cowboys',      passOff:86,rushOff:84,passDef:82,rushDef:85},
    {name:'Houston Texans',      passOff:84,rushOff:81,passDef:79,rushDef:80},
    {name:'Los Angeles Rams',    passOff:84,rushOff:80,passDef:80,rushDef:81},
  ],
  divisional:[
    {name:'Philadelphia Eagles', passOff:85,rushOff:88,passDef:84,rushDef:87},
    {name:'Buffalo Bills',       passOff:92,rushOff:81,passDef:86,rushDef:84},
    {name:'Baltimore Ravens',    passOff:83,rushOff:90,passDef:85,rushDef:89},
    {name:'Pittsburgh Steelers', passOff:81,rushOff:84,passDef:89,rushDef:87},
    {name:'New England Patriots',passOff:83,rushOff:85,passDef:92,rushDef:89},
    {name:'Los Angeles Chargers',passOff:86,rushOff:79,passDef:82,rushDef:80},
  ],
  confChamp:[
    {name:'Kansas City Chiefs',  passOff:94,rushOff:86,passDef:84,rushDef:86},
    {name:'San Francisco 49ers', passOff:89,rushOff:93,passDef:88,rushDef:90},
    {name:'Buffalo Bills',       passOff:92,rushOff:81,passDef:86,rushDef:84},
    {name:'Philadelphia Eagles', passOff:85,rushOff:88,passDef:84,rushDef:87},
    {name:'Baltimore Ravens',    passOff:83,rushOff:90,passDef:85,rushDef:89},
  ],
  superBowl:[
    // NFC Champions only — user's team is AFC and faces NFC in the Super Bowl
    {name:'San Francisco 49ers', passOff:89,rushOff:93,passDef:88,rushDef:90},
    {name:'Philadelphia Eagles', passOff:85,rushOff:88,passDef:84,rushDef:87},
    {name:'Dallas Cowboys',      passOff:86,rushOff:84,passDef:82,rushDef:85},
    {name:'Detroit Lions',       passOff:89,rushOff:83,passDef:75,rushDef:77},
    {name:'Green Bay Packers',   passOff:87,rushOff:79,passDef:81,rushDef:82},
    {name:'Minnesota Vikings',   passOff:86,rushOff:80,passDef:79,rushDef:79},
    {name:'Tampa Bay Buccaneers',passOff:84,rushOff:78,passDef:82,rushDef:82},
  ],
};

// ── Game simulation ───────────────────────────────────────────────────────────
function snapToNFL(s) {
  if (s<=0) return 0;
  if (s===1) return 0; if (s===4) return 3; if (s===5) return 6; if (s===8) return 7;
  return Math.min(56,s);
}

export function simulateGame(units,opp,chem,seed) {
  const r=(n)=>seeded(seed+n*97);
  const home=opp.home?2.5:0;
  const passAdv=units.passOff+chem*0.55+home-opp.passDef;
  const rushAdv=units.rushOff+chem*0.25+home*0.4-opp.rushDef;
  const passYds=Math.round(Math.max(60,245+passAdv*3.3+(r(1)-0.5)*85));
  const rushYds=Math.round(Math.max(30,112+rushAdv*2.1+(r(2)-0.5)*52));
  const toRisk=Math.max(0,opp.passDef-units.passOff-chem*0.3)/120;
  const tos=r(3)<toRisk?1:0;
  // Realistic TD rate: avg multiplier ~2.5 → ~24 pts/game (NFL average)
  const tds=Math.max(0,Math.round((passYds+rushYds)/340*(1.5+r(4)*2.0)-tos*0.8));
  const teamScore=snapToNFL(tds*7+Math.round((1+r(5)*1.4)*0.78)*3+Math.round((r(6)-0.5)*5));

  const oppPassAdv=opp.passOff-units.passDef-chem*0.45;
  const oppRushAdv=opp.rushOff-units.rushDef-chem*0.20;
  const oppPassYds=Math.round(Math.max(55,245+oppPassAdv*3.3+(r(7)-0.5)*85));
  const oppRushYds=Math.round(Math.max(25,112+oppRushAdv*2.1+(r(8)-0.5)*52));
  const oppTds=Math.max(0,Math.round((oppPassYds+oppRushYds)/340*(1.5+r(9)*2.0)));
  let oppScore=snapToNFL(oppTds*7+Math.round((1+r(10)*1.2)*0.78)*3+Math.round((r(11)-0.5)*5));

  // OT: ~94% of tied regulation games resolve to a winner (mirrors real NFL OT stats).
  // Keeps ties vanishingly rare — expect 0–1 per season at most.
  let finalTeam=teamScore, finalOpp=oppScore;
  let result=finalTeam>finalOpp?'W':finalTeam<finalOpp?'L':'T';
  if (result==='T' && seeded(seed+777731)<0.94) {
    if (seeded(seed+777733)>0.5) { finalTeam+=3; result='W'; }
    else                         { finalOpp +=3; result='L'; }
  }

  return {
    teamScore:finalTeam,oppScore:finalOpp,result,
    passYds,rushYds,oppPassYds,oppRushYds,
    tds,oppTds,
  };
}

// ── Playoff simulation ────────────────────────────────────────────────────────
function simulatePlayoffs(units,chem,wins,seed) {
  let madePlayoffs=wins>=9;
  if (wins===8) madePlayoffs=seeded(seed+88888)<0.35;
  if (wins===7) madePlayoffs=seeded(seed+77777)<0.08;
  if (!madePlayoffs) return {madePlayoffs:false};

  const hasBye=wins>=14;
  const rounds=[];
  let eliminated=false,wonSuperBowl=false;
  const roundDefs=[
    {key:'wildcard',  label:'Wild Card'},
    {key:'divisional',label:'Divisional Round'},
    {key:'confChamp', label:'Conference Championship'},
    {key:'superBowl', label:'Super Bowl'},
  ];

  if (hasBye) rounds.push({round:'Wild Card',bye:true});

  for (let ri=hasBye?1:0;ri<roundDefs.length&&!eliminated;ri++) {
    const def=roundDefs[ri];
    const pool=PLAYOFF_POOLS[def.key];
    const oppTeam=pool[Math.floor(seeded(seed+ri*333+10000)*pool.length)];
    const g=simulateGame(units,{...oppTeam,home:false},chem,seed+ri*4999+20000);
    // No ties in playoffs — OT field goal breaks it
    let pgResult=g.result, pgTeam=g.teamScore, pgOpp=g.oppScore;
    if (pgResult==='T') {
      if (seeded(seed+ri*777+55555)>0.5) { pgTeam+=3; pgResult='W'; }
      else                                { pgOpp +=3; pgResult='L'; }
    }
    rounds.push({round:def.label,opponent:oppTeam.name,
                 teamScore:pgTeam,oppScore:pgOpp,result:pgResult});
    if (pgResult==='L') eliminated=true;
    if (ri===3&&pgResult==='W') wonSuperBowl=true;
  }

  return {madePlayoffs:true,hasBye,rounds,wonSuperBowl,eliminated};
}

// ── Full season ───────────────────────────────────────────────────────────────
export function simulateSeason(roster,_slots,seed=Date.now(),eraMode='modern') {
  const units=getUnitRatings(roster);
  const {bonus:chem,notes:chemNotes}=calculateChemistry(roster);
  const schedule=generateSchedule(seed,eraMode);
  const games=[];
  let totalPassYds=0,totalRushYds=0,totalOppPassYds=0,totalOppRushYds=0;

  for (const opp of schedule) {
    const g=simulateGame(units,opp,chem,seed+opp.week*1337);
    games.push({...opp,...g});
    totalPassYds+=g.passYds; totalRushYds+=g.rushYds;
    totalOppPassYds+=g.oppPassYds; totalOppRushYds+=g.oppRushYds;
  }

  const wins=games.filter(g=>g.result==='W').length;
  const losses=games.filter(g=>g.result==='L').length;
  const ties=games.filter(g=>g.result==='T').length;
  const pf=games.reduce((a,g)=>a+g.teamScore,0);
  const pa=games.reduce((a,g)=>a+g.oppScore,0);
  const playoffs=simulatePlayoffs(units,chem,wins,seed);

  return {games,wins,losses,ties,pf,pa,
          totalPassYds,totalRushYds,totalOppPassYds,totalOppRushYds,
          chemistry:chem,chemNotes,units,playoffs};
}

// ── Player season stats ───────────────────────────────────────────────────────
export function generatePlayerStats(player,slotId,seasonTotals={}) {
  const {totalPassYds=3500,totalRushYds=1500,totalOppPassYds=3200,wins=9}=seasonTotals;
  const ovr=player.overall;
  const t=Math.max(0,Math.min(1,(ovr-75)/24));
  const seed=hashStr(player.name+(slotId||''));
  const jit=(n)=>0.93+seeded(seed+n)*0.14;
  const pos=player.positions[0];

  switch (pos) {
    case 'QB': {
      const att=Math.round((430+t*130)*jit(1));
      const cmp=Math.round(att*(0.57+t*0.11)*jit(2));
      const yds=Math.round(totalPassYds*jit(3));
      const td=Math.max(0,Math.round(yds/(110-t*10)*jit(4)));
      const int=Math.max(0,Math.round((16-t*12)*jit(5)));
      const rtg=+Math.min(158.3,74+t*44+(jit(6)-1)*8).toFixed(1);
      return {CMP:cmp,ATT:att,YDS:yds,TD:td,INT:int,RTG:rtg};
    }
    case 'RB': {
      const share=slotId==='rb1'?0.62:0.38;
      const rYds=Math.round(totalRushYds*share*(0.88+t*0.22)*jit(1));
      const car=Math.round(rYds/(3.6+t*1.7));
      const td=Math.max(0,Math.round(rYds/110*jit(2)));
      const rec=Math.round((22+t*46)*jit(3));
      const recYds=Math.round(rec*(7+t*5)*jit(4));
      return {CAR:car,YDS:rYds,AVG:+(rYds/Math.max(car,1)).toFixed(1),TD:td,REC:rec,'REC YDS':recYds};
    }
    case 'WR': {
      // Real NFL target share: WR1 ~27%, WR2 ~19%, WR3 ~13%.
      // The remaining ~41% of QB yards goes to unnamed slot WRs, RBs as receivers, etc.
      // This prevents stat inflation in casual mode where only 2-3 receivers are on the roster.
      const share=({wr1:0.27,wr2:0.19,wr3:0.13})[slotId]??0.17;
      const recYds=Math.round(totalPassYds*share*(0.80+t*0.24)*jit(1));
      const rec=Math.round(recYds/(10+t*5)*jit(2));
      const td=Math.max(0,Math.round(recYds/155*jit(3)));
      return {TGT:Math.round(rec/(0.61+t*0.14)),REC:rec,YDS:recYds,AVG:+(recYds/Math.max(rec,1)).toFixed(1),TD:td};
    }
    case 'TE': {
      // TE gets ~10% of QB yards (realistic NFL share)
      const recYds=Math.round(totalPassYds*0.10*(0.72+t*0.44)*jit(1));
      const rec=Math.round(recYds/(9+t*4)*jit(2));
      const td=Math.max(0,Math.round(recYds/138*jit(3)));
      return {TGT:Math.round(rec/(0.63+t*0.11)),REC:rec,YDS:recYds,TD:td};
    }
    case 'OL': {
      const gms=Math.min(17,Math.round((12+t*5)*jit(1)));
      const snps=Math.round(gms*(54+t*9)*jit(2));
      return {GMS:gms,SNPS:snps,'SKS ALL':Math.max(0,Math.round((8-t*7)*jit(3)))};
    }
    case 'DL': {
      const pb=Math.max(0,(3600-totalOppPassYds)/180);
      return {
        SACKS:roundToHalf(Math.max(0,(2+t*13.5+pb)*jit(1))),
        TKL:Math.round((22+t*50)*jit(2)),
        TFL:Math.round((4+t*18)*jit(3)),
        FF:Math.max(0,Math.round(t*3.5*jit(4))),
      };
    }
    case 'LB': {
      return {
        TKL:Math.round((70+t*75)*jit(1)),
        SACKS:roundToHalf(Math.max(0,(0.5+t*8)*jit(2))),
        INT:Math.max(0,Math.round(t*5*jit(3))),
        PBU:Math.round((3+t*8)*jit(4)),
      };
    }
    case 'CB': {
      const cb_pb=Math.max(0,(3600-totalOppPassYds)/280);
      return {
        TGT:Math.round((62-t*20)*jit(1)),
        INT:Math.max(0,Math.round((t*7+cb_pb*0.5)*jit(2))),
        PBU:Math.round((5+t*17+cb_pb)*jit(3)),
        TKL:Math.round((35+t*44)*jit(4)),
      };
    }
    case 'S': {
      return {
        TKL:Math.round((65+t*66)*jit(1)),
        INT:Math.max(0,Math.round(t*6*jit(2))),
        PBU:Math.round((4+t*13)*jit(3)),
        FF:Math.max(0,Math.round(t*3*jit(4))),
      };
    }
    case 'K': {
      const fga=Math.round((23+t*14)*jit(1));
      const fgm=Math.min(fga,Math.round(fga*(0.70+t*0.26)*jit(2)));
      return {
        FGM:fgm,FGA:fga,
        'FG%':`${Math.round(fgm/Math.max(fga,1)*100)}%`,
        LNG:Math.round((44+t*18)*jit(3)),
        PTS:Math.round(fgm*3+wins*2.6*jit(4)),
      };
    }
    default: return {};
  }
}

// ── Interactive playoff helpers ───────────────────────────────────────────────
// Returns just the opponent name — call this to SHOW who you're playing before simulating
export function getPlayoffOpponent(roundKey, gameSeed) {
  const pool = PLAYOFF_POOLS[roundKey];
  if (!pool) return null;
  const idx = Math.floor(seeded(gameSeed + 7193) * pool.length);
  return pool[idx].name;
}

// Full playoff game simulation (uses same seed as getPlayoffOpponent → same opponent)
export function simulatePlayoffGame(units, chem, roundKey, gameSeed) {
  const pool = PLAYOFF_POOLS[roundKey];
  if (!pool) return null;
  const oppIdx = Math.floor(seeded(gameSeed + 7193) * pool.length);
  const opp    = pool[oppIdx];
  const g      = simulateGame(units, { ...opp, home: false }, chem, gameSeed);

  // Resolve OT first so `result` is final before box-score calculations
  let { teamScore, oppScore, result } = g;
  if (result === 'T') {
    if (seeded(gameSeed + 99991) > 0.5) { teamScore += 3; result = 'W'; }
    else                                  { oppScore  += 3; result = 'L'; }
  }

  // Box score stats — use tds/oppTds from the game engine so they match the score
  const r = (n) => seeded(gameSeed + n * 173 + 5000);
  const tds     = g.tds;
  const passTDs = Math.max(0, Math.round(tds * (0.55 + r(1) * 0.3)));
  const rushTDs = Math.max(0, tds - passTDs);
  const ints    = result === 'L'
    ? Math.max(0, Math.round(r(2) * 3))
    : Math.max(0, Math.round(r(2) * 1.2));
  const sacks   = roundToHalf(Math.max(0, (1 + r(3) * 4.5) * (opp.passDef / 85)));

  const oppTdsBox  = g.oppTds;
  const oppPassTDs = Math.max(0, Math.round(oppTdsBox * (0.55 + r(4) * 0.3)));
  const oppRushTDs = Math.max(0, oppTdsBox - oppPassTDs);
  const oppInts    = result === 'W'
    ? Math.max(0, Math.round(r(5) * 2.5))
    : Math.max(0, Math.round(r(5) * 1.0));
  const oppSacks   = roundToHalf(Math.max(0, r(6) * 4));

  return {
    opponent: opp.name,
    teamScore, oppScore, result,
    // Our box score
    passYds: g.passYds, rushYds: g.rushYds, passTDs, rushTDs, ints, sacks,
    // Opponent box score
    oppPassYds: g.oppPassYds, oppRushYds: g.oppRushYds,
    oppPassTDs, oppRushTDs, oppInts, oppSacks,
  };
}

// ── Narrative ─────────────────────────────────────────────────────────────────
export function getSeasonNarrative(wins, losses = 0, ties = 0) {
  const rec = ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
  if (wins===17) return {emoji:'🏆',title:'17–0 — PERFECT SEASON!',     sub:'The greatest team ever assembled. Undefeated. Untouchable. Legend.'};
  if (wins>=15)  return {emoji:'🔥',title:`${rec} — Dominant`,           sub:'Dynasty-caliber. One of the greatest seasons in NFL history.'};
  if (wins>=13)  return {emoji:'💪',title:`${rec} — Playoff Ready`,      sub:'A legitimate Super Bowl contender. Elite roster.'};
  if (wins>=10)  return {emoji:'📈',title:`${rec} — Playoff Berth`,      sub:'Solid season. Dangerous in January.'};
  if (wins>=8)   return {emoji:'😤',title:`${rec} — Bubble Team`,        sub:'On the playoff bubble. A few breaks went the wrong way.'};
  if (wins>=5)   return {emoji:'😞',title:`${rec} — Rough Season`,       sub:"Talent was there. Execution wasn't."};
  return           {emoji:'💀',title:`${rec} — Disaster`,                sub:'Historically bad. Back to the draft board.'};
}
