import { runSync } from '../lib/sync-engine.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { meta } = await runSync({ flagshipCount: 24 });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      ok: true,
      syncedAt: meta.lastSyncedIso,
      totalFreeOpportunities: meta.totalFreeOpportunities,
      totalPaidFilteredOut: meta.totalPaidFilteredOut,
      prunedExpiredCount: meta.prunedExpiredCount,
      aiMode: meta.aiMode,
      aiAuditedCount: meta.aiAuditedCount,
      sourceReports: meta.sourceReports,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Sync failed',
    });
  }
}
