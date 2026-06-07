// Shared team logo utility — ESPN CDN
// https://a.espncdn.com/i/teamlogos/nfl/500/{abbrev}.png

export const TEAM_ESPN = {
  Cardinals:'ari',  Falcons:'atl',   Ravens:'bal',    Bills:'buf',
  Panthers:'car',   Bears:'chi',     Bengals:'cin',   Browns:'cle',
  Cowboys:'dal',    Broncos:'den',   Lions:'det',     Packers:'gb',
  Texans:'hou',     Colts:'ind',     Jaguars:'jax',   Chiefs:'kc',
  Raiders:'lv',     Chargers:'lac',  Dolphins:'mia',  Vikings:'min',
  Patriots:'ne',    Saints:'no',     Giants:'nyg',    Jets:'nyj',
  Eagles:'phi',     Steelers:'pit',  Rams:'lar',      '49ers':'sf',
  Seahawks:'sea',   Buccaneers:'tb', Titans:'ten',    Commanders:'wsh',
};

export function teamLogoUrl(teamName) {
  if (!teamName) return null;
  let abbr = TEAM_ESPN[teamName];
  if (!abbr) {
    // Full name like "Chicago Bears" → extract last word "Bears"
    // Edge: "San Francisco 49ers" → "49ers"
    const nick = teamName.split(' ').pop();
    abbr = TEAM_ESPN[nick];
  }
  return abbr ? `https://a.espncdn.com/i/teamlogos/nfl/500/${abbr}.png` : null;
}
