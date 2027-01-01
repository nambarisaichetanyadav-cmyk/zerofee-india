import { runSync } from '../lib/sync-engine.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { opportunities, meta } = await runSync({ flagshipCount: 24, enrichCovers: false });
    // Edge cache for 1 hour, serve stale while revalidating for 24h so every visit stays fast & fresh
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({ opportunities, meta });
  } catch (err) {
    return res.status(500).json({
      error: 'Live sync temporarily unavailable',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
