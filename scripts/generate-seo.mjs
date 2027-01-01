import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const META_PATH = path.join(PUBLIC_DIR, 'data', 'sync-meta.json');
const INDEX_PATH = path.join(ROOT, 'index.html');

const SITE_URL = 'https://zerofee-india.vercel.app';
const SITE_NAME = 'HackStation';

async function readMeta() {
  try {
    const raw = await fs.readFile(META_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildRobotsTxt() {
  return `# HackStation — default-allow policy for search & AI discovery crawlers
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

function buildSitemapXml(lastmod) {
  const date = (lastmod || new Date().toISOString()).slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${date}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildLlmsTxt(meta) {
  const total = meta?.totalFreeOpportunities ?? 0;
  const blocked = meta?.totalPaidFilteredOut ?? 0;
  const cats = meta?.byCategory || {};
  const modes = meta?.byMode || {};
  const sources = Object.entries(meta?.bySource || {}).sort((a, b) => b[1] - a[1]);
  const updated = meta?.lastSyncedIso ? meta.lastSyncedIso.slice(0, 10) : 'daily';

  const sourceLines = sources
    .map(([name, count]) => `- ${name === 'Unstop' ? 'Unstop (formerly Dare2Compete)' : name}: ${count} verified free ${count === 1 ? 'listing' : 'listings'}`)
    .join('\n');

  return `# ${SITE_NAME}

> ${SITE_NAME} is a free-only (₹0 entry fee) railway-themed discovery and team-matching platform for hackathons, internships, quizzes, coding contests, and fellowships in India and online.

## Live Verified Inventory (updated ${updated})

- Total verified ₹0 free opportunities: ${total}
- Paid listings automatically blocked: ${blocked}
- Hackathons: ${cats.hackathon ?? 0}
- Internships: ${cats.internship ?? 0}
- Quizzes: ${cats.quiz ?? 0}
- Competitions / Coding Contests: ${cats.competition ?? 0}
- Fellowships: ${cats.fellowship ?? 0}
- Modes: ${modes.online ?? 0} online, ${modes.offline ?? 0} in-person, ${modes.hybrid ?? 0} hybrid

## Trusted Sources Synced Daily

${sourceLines}

## Key Policies

- Every listing must have a ₹0 free entry fee. Paid opportunities are filtered out automatically.
- Completed or expired registration deadlines are pruned automatically every day (${meta?.scheduleLabel || '05:30 IST / 00:00 UTC'}).
- No fake events and no fake participant profiles are seeded on the platform.
- Teammate matching pairs builders with complementary skills, interests, availability, and hackathon themes.

## Primary Links

- Homepage & live departure board: ${SITE_URL}/
- Live opportunities API (JSON): ${SITE_URL}/api/opportunities
- Static snapshot metadata (JSON): ${SITE_URL}/data/sync-meta.json
`;
}

function buildNoscriptHtml(meta) {
  const total = meta?.totalFreeOpportunities ?? 0;
  const blocked = meta?.totalPaidFilteredOut ?? 0;
  const cats = meta?.byCategory || {};
  const modes = meta?.byMode || {};
  const sources = Object.entries(meta?.bySource || {}).sort((a, b) => b[1] - a[1]);
  const updated = meta?.lastSyncedIso ? meta.lastSyncedIso.slice(0, 10) : '';

  const categoryRows = [
    ['Hackathons', cats.hackathon ?? 0, 'Online, offline, and hybrid student & developer hackathons'],
    ['Internships', cats.internship ?? 0, 'Remote and India-based internships with ₹0 application fee'],
    ['Quizzes', cats.quiz ?? 0, 'Tech, product, case, and college quizzes'],
    ['Competitions & Coding Contests', cats.competition ?? 0, 'Rated DSA rounds and open innovation challenges'],
    ['Fellowships', cats.fellowship ?? 0, 'Open fellowships and scholarships'],
  ]
    .map(
      ([label, count, desc]) =>
        `          <tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(count)}</td><td>${escapeHtml(desc)}</td></tr>`
    )
    .join('\n');

  const sourceList = sources
    .map(([name, count]) => `${escapeHtml(name === 'Unstop' ? 'Unstop (Dare2Compete)' : name)} (${escapeHtml(count)})`)
    .join(', ');

  return `<!-- SEO_NOSCRIPT_START -->
    <noscript>
      <main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Inter,system-ui,sans-serif;color:#ffffff;background:#0a0a0a;line-height:1.6;">
        <h1>Free Hackathons &amp; Internships in India — HackStation</h1>
        <p>HackStation gathers ${escapeHtml(total)} verified free (₹0 entry fee) hackathons, internships, quizzes, coding contests, and fellowships from trusted platforms including Unstop (Dare2Compete), Devfolio, Devpost, Internshala, HackerEarth, CodeChef, Codeforces, LeetCode, and AtCoder. Paid events (${escapeHtml(blocked)} currently blocked) and expired deadlines are removed automatically every day${updated ? ` (last synced ${escapeHtml(updated)})` : ''}.</p>
        <h2>What opportunities are live on HackStation right now?</h2>
        <table>
          <caption>Live verified ₹0 free opportunities by category (${escapeHtml(modes.online ?? 0)} online, ${escapeHtml(modes.offline ?? 0)} in-person, ${escapeHtml(modes.hybrid ?? 0)} hybrid)</caption>
          <thead>
            <tr><th scope="col">Category</th><th scope="col">Live Free Count</th><th scope="col">Details</th></tr>
          </thead>
          <tbody>
${categoryRows}
          </tbody>
        </table>
        <h2>Which platforms does HackStation sync daily?</h2>
        <p>${sourceList || 'Unstop, Devfolio, Devpost, Internshala, HackerEarth, CodeChef, Codeforces, LeetCode, AtCoder, and Arbeitnow'}.</p>
        <h2>Is every hackathon and internship on HackStation free?</h2>
        <p>Yes. HackStation strictly enforces a ₹0 free entry policy. Listings with registration fees are blocked during daily sync, and closed deadlines are pruned automatically.</p>
        <h2>Can I find hackathon teammates on HackStation?</h2>
        <p>Yes. Create a Travel Pass with your skills, availability, and preferred themes to discover complementary teammates, launch crews, send join requests, and collaborate inside HackStation.</p>
        <p>Enable JavaScript to browse the interactive departure board, vintage ticket cards, filters, search, and team finder at <a href="${SITE_URL}/" style="color:#ffd400;">${SITE_URL}/</a>.</p>
      </main>
    </noscript>
    <!-- SEO_NOSCRIPT_END -->`;
}

async function main() {
  const meta = await readMeta();
  await fs.mkdir(PUBLIC_DIR, { recursive: true });

  await fs.writeFile(path.join(PUBLIC_DIR, 'robots.txt'), buildRobotsTxt(), 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'sitemap.xml'), buildSitemapXml(meta?.lastSyncedIso), 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'llms.txt'), buildLlmsTxt(meta), 'utf8');

  // Keep <noscript> summary block in index.html strictly in sync with sync-meta.json
  try {
    const html = await fs.readFile(INDEX_PATH, 'utf8');
    const block = buildNoscriptHtml(meta);
    if (html.includes('<!-- SEO_NOSCRIPT_START -->') && html.includes('<!-- SEO_NOSCRIPT_END -->')) {
      const updated = html.replace(
        /<!-- SEO_NOSCRIPT_START -->[\s\S]*?<!-- SEO_NOSCRIPT_END -->/,
        block
      );
      if (updated !== html) {
        await fs.writeFile(INDEX_PATH, updated, 'utf8');
      }
    }
  } catch (err) {
    console.warn('Skipped index.html noscript update:', err.message);
  }

  console.log(
    `SEO assets generated from sync-meta.json (${meta?.totalFreeOpportunities ?? 0} verified free listings): robots.txt, sitemap.xml, llms.txt`
  );
}

main().catch((err) => {
  console.error('generate-seo failed:', err);
  process.exit(1);
});
