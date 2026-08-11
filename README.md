# 17-0 Showdown

Draft a roster from every era of NFL history and find out whether it can go 17-0.

**[Play it →](https://17-0-showdown.com)**

![The draft board](marketing/screenshots/02-draft-pick.png)

## How it works

You're dealt squads from a pool of roughly 11,000 players spanning the 1970s to the
present — the '72 Dolphins, the '85 Bears, the 2007 Patriots, last season's roster. Spin
for a team, pick one player off it, and repeat until every slot in your formation is
filled. You never get to cherry-pick freely: you take what the wheel gives you, which is
the whole game.

Then the season simulates. Seventeen games, a box score for each, and a playoff bracket
if you survive the regular season. A perfect run gets you on the leaderboard.

## Modes

| Mode | What it is |
| --- | --- |
| **Season** | The main run — draft a squad, simulate 17 games, chase the perfect season. |
| **Playoffs** | Survive the regular season and the bracket opens up, through to the Super Bowl. |
| **Daily Challenge** | One fixed draft seed a day, same for everybody, ranked against the field. |
| **Vs Bot** | Head-to-head draft against the CPU, then the two squads play. |
| **Online Match** | Same thing against another person. |
| **Squad Builder** | Build to a set of requirements rather than drafting blind. |

Eras can be narrowed to a single decade or opened up to all of them. Formation choice
ranges from a casual twelve-slot layout to full 22-man depth.

## The simulation

`src/utils/simulate.js` scores a roster on a positional-weighted overall — quarterback
carries roughly three times the weight of a kicker — and plays each game from a seeded
PRNG, so the same squad and seed always produce the same season. Box scores are
generated per game rather than derived from the final score, and stats follow NFL
conventions (sacks in half increments, and so on). Heavy simulations run in a worker so
the UI doesn't block.

## Stack

React 18 and Vite, CSS Modules, no UI framework. Supabase handles accounts, cloud-saved
teams, leaderboards, and public profiles — all authorisation enforced through RLS
policies rather than client-side checks. The game stays fully playable as a guest; the
sign-in gate only appears when you try to save a team or submit a score. Deployed on
Vercel, with `api/monitor.js` running as a cron-triggered health check that alerts to
Discord if the site goes down.

## Layout

```
src/components/    screens — Landing, Setup, Draft, Results, Playoffs, Leaderboard, Profile
src/data/          player pools by decade, team squads, formation schemes
src/utils/         simulate.js and its worker, player pool, saved teams, analytics, auth
api/               Vercel serverless — uptime monitor
docs/design/       design specs and implementation plans
```

## Running it locally

Requires Node 20+.

```bash
npm install
npm run dev
```

The dev server runs on port 3170. Accounts, leaderboards, and cloud saves need a
Supabase project — set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a local
`.env`. Without them the game still runs; only the online features are inert.

```bash
npm run build      # production build to dist/
npm run preview    # serve the build
```
