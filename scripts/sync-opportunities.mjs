import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSync } from '../lib/sync-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'data');
const OUT_OPPS = path.join(OUT_DIR, 'opportunities.json');
const OUT_META = path.join(OUT_DIR, 'sync-meta.json');
const FLAGSHIP_PATH = path.join(ROOT, 'src', 'data', 'flagship-portals.json');

async function main() {
  console.log('Starting HackStation daily sync across 11 trusted sources…');
  await fs.mkdir(OUT_DIR, { recursive: true });

  let previousItems = [];
  try {
    previousItems = JSON.parse(await fs.readFile(OUT_OPPS, 'utf8'));
    if (!Array.isArray(previousItems)) previousItems = [];
  } catch {
    previousItems = [];
  }

  let flagshipCount = 24;
  try {
    const flagships = JSON.parse(await fs.readFile(FLAGSHIP_PATH, 'utf8'));
    flagshipCount = Array.isArray(flagships) ? flagships.length : 24;
  } catch {
    flagshipCount = 24;
  }

  const { opportunities, meta } = await runSync({ previousItems, flagshipCount });

  await fs.writeFile(OUT_OPPS, JSON.stringify(opportunities, null, 2), 'utf8');
  await fs.writeFile(OUT_META, JSON.stringify(meta, null, 2), 'utf8');

  console.log(
    `Sync complete: ${meta.totalFreeOpportunities} verified ₹0 live | ${meta.totalPaidFilteredOut} paid blocked | ${meta.prunedExpiredCount} expired/closed pruned | AI mode: ${meta.aiMode}`
  );
  for (const rep of meta.sourceReports) {
    console.log(
      `  - ${rep.source}: ${rep.status} fetched=${rep.fetchedCount} kept=${rep.keptFreeCount} paidBlocked=${rep.rejectedPaidCount} pruned=${rep.rejectedClosedOrInvalid}`
    );
  }
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
