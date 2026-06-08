/**
 * /api/monitor — persistent health monitor for 17-0-ten.vercel.app
 *
 * Called by:
 *   - Vercel cron (see vercel.json) — once per hour on Hobby, up to 1/min on Pro
 *   - cron-job.org external trigger (free, every 10 min) — no auth required
 *
 * Env vars (set in Vercel dashboard → Settings → Environment Variables):
 *   MONITOR_DISCORD_WEBHOOK  — Discord webhook URL for alerts (optional)
 *   VITE_SUPABASE_URL        — already set for analytics
 *   VITE_SUPABASE_ANON_KEY   — already set for analytics
 */

const LIVE_URL   = 'https://17-0-ten.vercel.app';
const REDDIT_URL = 'https://www.reddit.com/r/Madden/comments/1u07knl/.json?limit=100&raw_json=1';

const BUG_KEYWORDS = [
  'not working', "doesn't work", 'doesnt work', 'broken', 'crash',
  'error', 'bug', 'stuck', 'nothing happens', "won't", 'wont',
  "can't", 'cant', 'blank screen', 'not loading', 'freezes', 'frozen',
  'doesnt do anything', "doesn't do anything", 'no response',
];

// Known-fixed topics — skip these to avoid re-alerting on resolved issues
const KNOWN_FIXED = [
  'playoffs not simulating',
  "can't click any of the positions",
  'cant click any',
  "mobile version",
  "it'll work soon",
  'fixing this soon',
  'mb, issue with the mobile',
];

function isBugComment(body = '') {
  const low = body.toLowerCase();
  if (KNOWN_FIXED.some(phrase => low.includes(phrase))) return false;
  return BUG_KEYWORDS.some(kw => low.includes(kw));
}

async function checkSiteHealth() {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 9000);
  try {
    const r = await fetch(LIVE_URL, { signal: controller.signal });
    clearTimeout(tid);
    const text = await r.text();
    const titleOk = text.includes('17-0 | Build The Greatest NFL Roster');
    const ok = r.status === 200 && titleOk;
    return {
      name: 'site-health',
      ok,
      detail: ok
        ? 'HTTP 200, title tag correct'
        : `HTTP ${r.status}, title present: ${titleOk}`,
    };
  } catch (e) {
    clearTimeout(tid);
    return { name: 'site-health', ok: false, error: e.message };
  }
}

async function checkReddit() {
  try {
    const r = await fetch(REDDIT_URL, {
      headers: { 'User-Agent': '17-0-monitor/1.0 (automated health check)' },
    });
    if (!r.ok) return { name: 'reddit-scan', ok: true, detail: `Reddit API ${r.status} — skipped` };

    const data = await r.json();
    const nowSec = Date.now() / 1000;
    const TWO_HOURS = 7200;

    // Flatten top-level + one level of replies
    const allComments = [];
    for (const top of (data[1]?.data?.children || [])) {
      if (top.data) allComments.push(top.data);
      for (const reply of (top.data?.replies?.data?.children || [])) {
        if (reply.data) allComments.push(reply.data);
      }
    }

    const recent = allComments.filter(c => nowSec - (c.created_utc || 0) < TWO_HOURS);
    const bugs   = recent.filter(c => isBugComment(c.body));

    return {
      name:   'reddit-scan',
      ok:     bugs.length === 0,
      recent: recent.length,
      bugs:   bugs.map(c => ({
        author: c.author,
        body:   (c.body || '').slice(0, 200),
        age:    `${Math.round((nowSec - c.created_utc) / 60)}m ago`,
      })),
    };
  } catch (e) {
    // Reddit is non-critical — don't fail the whole check
    return { name: 'reddit-scan', ok: true, error: e.message, detail: 'Reddit fetch failed — skipped' };
  }
}

async function sendDiscordAlert(webhookUrl, report) {
  const lines = [
    `## ⚠️ 17-0 Monitor Alert  —  ${report.timestamp}`,
    '',
  ];

  for (const check of report.checks) {
    if (check.ok) continue;
    if (check.name === 'site-health') {
      lines.push(`**🔴 Site health:** ${check.detail || check.error}`);
    }
    if (check.name === 'reddit-scan' && check.bugs?.length) {
      lines.push(`**🟡 New Reddit bug reports (last 2 h):**`);
      for (const b of check.bugs) {
        lines.push(`• **${b.author}** (${b.age}): ${b.body}`);
      }
    }
  }

  lines.push('', `_Live: ${LIVE_URL}_`);

  await fetch(webhookUrl, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ content: lines.join('\n').slice(0, 2000) }),
  });
}

export default async function handler(req, res) {
  const t0 = Date.now();

  // Run checks in parallel
  const [siteCheck, redditCheck] = await Promise.all([
    checkSiteHealth(),
    checkReddit(),
  ]);

  const report = {
    timestamp: new Date().toISOString(),
    healthy:   siteCheck.ok && redditCheck.ok,
    durationMs: Date.now() - t0,
    checks:    [siteCheck, redditCheck],
  };

  // Alert via Discord if anything is broken and webhook is configured
  const webhook = process.env.MONITOR_DISCORD_WEBHOOK;
  if (!report.healthy && webhook) {
    try { await sendDiscordAlert(webhook, report); } catch { /* non-critical */ }
  }

  res.status(200).json(report);
}
