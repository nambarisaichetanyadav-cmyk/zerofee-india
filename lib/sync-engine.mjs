/**
 * ZeroFee India — Shared Sync, Auto-Pruning & AI Audit Engine
 *
 * Pure ES module (zero external npm deps) shared by:
 *   - scripts/sync-opportunities.mjs (local CLI & GitHub Actions daily cron)
 *   - api/opportunities.js & api/sync.js (Vercel Serverless Functions & Vercel Cron)
 *
 * Live Public Sources (11 platforms):
 *   1. Unstop (formerly Dare2Compete — hackathons, internships, quizzes, competitions, scholarships)
 *   2. Devfolio (India + open online hackathons)
 *   3. Devpost (open-to-public global online hackathons)
 *   4. Internshala (WFH, CS, Web Dev, Data Science, UI/UX & general Indian internships)
 *   5. HackerEarth (ongoing & upcoming hackathons/challenges)
 *   6. CodeChef (upcoming free Starters & coding contests)
 *   7. Codeforces (upcoming free rated Div. 1/2/3/Educational rounds)
 *   8. LeetCode (upcoming free Weekly & Biweekly contests)
 *   9. AtCoder (upcoming free rated Beginner/Regular/Grand contests)
 *  10. Remotive (open global remote internships)
 *  11. Arbeitnow (open international & remote internships)
 *
 * AI Fee & Deadline Cleanup Audit Layer:
 *   - If GEMINI_API_KEY is set -> runs Gemini 2.0 Flash JSON audit (batched) to delete hidden-fee OR closed/expired listings
 *   - Else if OPENAI_API_KEY is set -> runs OpenAI gpt-4o-mini JSON audit (batched)
 *   - Otherwise -> transparent deterministic heuristic fee & deadline audit (100% of items, always succeeds reliably)
 */

const PAID_FEE_REGEX =
  /(?<!no\s)(?<!zero\s)(?<!without\s)(?<!free\s)\b(registration\s+(fee|charges?)\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|entry\s+(fee|charges?)\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|participation\s+(fee|charges?)\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|ticket\s+price\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|security\s+deposit\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|refundable\s+deposit\s*(of|:|is)?\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*|mandatory\s+paid\s+workshop|paid\s+ticket|buy\s+tickets?|purchase\s+(a\s+)?pass|pay\s+(rs\.?|inr|₹)\s*[1-9]\d*\s+to\s+register|fee\s*:\s*(rs\.?|inr|₹|\$)\s*[1-9]\d*)\b/i;

const CLOSED_TEXT_REGEX =
  /\b(registrations?\s+(are\s+)?(now\s+)?closed|applications?\s+(are\s+)?(now\s+)?closed|registration\s+has\s+ended|contest\s+(has\s+)?ended|event\s+(has\s+)?concluded|no\s+longer\s+accepting\s+(applications|submissions|entries))\b/i;

function stripHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max = 240) {
  if (!text) return '';
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + '…';
}

function formatDeadline(iso, nowMs) {
  if (!iso) return 'Check official portal';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Check official portal';
  const diffDays = Math.ceil((d.getTime() - nowMs) / (1000 * 60 * 60 * 24));
  const datePart = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  if (diffDays < 0) return `Closed (${datePart})`;
  if (diffDays === 0) return `Closes today · ${datePart}`;
  if (diffDays === 1) return `1 day left · ${datePart}`;
  if (diffDays <= 14) return `${diffDays} days left · ${datePart}`;
  return datePart;
}

function formatStartDate(iso, nowMs) {
  if (!iso) return 'Upcoming';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Upcoming';
  const diffHours = Math.round((d.getTime() - nowMs) / (1000 * 60 * 60));
  const datePart = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
  if (diffHours <= 0) return `Live · ${datePart}`;
  if (diffHours < 24) return `Starts in ${diffHours}h · ${datePart}`;
  const diffDays = Math.ceil(diffHours / 24);
  return `Starts in ${diffDays}d · ${datePart}`;
}

function isExpired(iso, nowMs, graceMs = 2 * 3600 * 1000) {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return t < nowMs - graceMs;
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'ZeroFeeIndia-DailySync/2.0',
      ...(opts.headers || {}),
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function parseUnstopMode(region, jobDetail) {
  const r = String(region || '').toLowerCase();
  const jt = String(jobDetail?.type || '').toLowerCase();
  if (r === 'hybrid' || jt === 'hybrid') return 'hybrid';
  if (r === 'offline' || jt === 'in_office' || jt === 'office') return 'offline';
  return 'online';
}

function formatUnstopReward(item, category) {
  if (category === 'internship' && item.jobDetail) {
    const jd = item.jobDetail;
    const min = Number(jd.min_salary) || 0;
    const max = Number(jd.max_salary) || 0;
    const val = max || min;
    if (jd.paid_unpaid === 'unpaid') {
      return { label: 'Unpaid · Certificate', numeric: 0, kind: 'certificate' };
    }
    if (val > 0 && !jd.not_disclosed) {
      const sym = jd.currency && String(jd.currency).includes('dollar') ? '$' : '₹';
      const period = jd.pay_in === 'yearly' ? '/yr' : jd.pay_in === 'weekly' ? '/wk' : '/mo';
      const formatted =
        min > 0 && max > min
          ? `${sym}${min.toLocaleString('en-IN')}–${max.toLocaleString('en-IN')}${period}`
          : `${sym}${val.toLocaleString('en-IN')}${period}`;
      return { label: formatted, numeric: sym === '$' ? val * 84 : val, kind: 'stipend' };
    }
    return { label: 'Stipend (see portal)', numeric: 0, kind: 'unknown' };
  }

  const prizes = Array.isArray(item.prizes) ? item.prizes : [];
  let totalCash = 0;
  let currency = 'INR';
  let hasCertificate = false;
  for (const p of prizes) {
    const cash = Number(p?.cash) || 0;
    if (cash > 0) {
      totalCash += cash;
      if (p?.currency && String(p.currency).includes('dollar')) currency = 'USD';
    }
    if (p?.certificate) hasCertificate = true;
  }
  if (totalCash > 0) {
    const sym = currency === 'USD' ? '$' : '₹';
    return {
      label: `${sym}${totalCash.toLocaleString('en-IN')} pool`,
      numeric: currency === 'USD' ? totalCash * 84 : totalCash,
      kind: 'prize',
    };
  }
  if (hasCertificate) {
    return { label: 'Certificate & recognition', numeric: 0, kind: 'certificate' };
  }
  return { label: 'See official details', numeric: 0, kind: 'unknown' };
}

function unstopCategoryMap(oppType) {
  switch (oppType) {
    case 'hackathons':
      return 'hackathon';
    case 'internships':
      return 'internship';
    case 'quizzes':
      return 'quiz';
    case 'scholarships':
      return 'fellowship';
    default:
      return 'competition';
  }
}

async function fetchUnstop(nowIso, nowMs) {
  const categories = [
    { key: 'hackathons', pages: 6, perPage: 50 },
    { key: 'internships', pages: 4, perPage: 50 },
    { key: 'quizzes', pages: 2, perPage: 50 },
    { key: 'competitions', pages: 3, perPage: 50 },
    { key: 'scholarships', pages: 1, perPage: 50 },
  ];

  const items = [];
  const rejectedSamples = [];
  const prunedSamples = [];
  let fetchedCount = 0;
  let rejectedPaidCount = 0;
  let rejectedClosedOrInvalid = 0;
  let hadError = false;

  const jobs = [];
  for (const cat of categories) {
    for (let page = 1; page <= cat.pages; page++) {
      jobs.push({ cat, page });
    }
  }

  const pageResults = await Promise.all(
    jobs.map(async ({ cat, page }) => {
      try {
        const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=${cat.key}&oppstatus=open&per_page=${cat.perPage}&page=${page}`;
        const json = await fetchJson(url);
        return { cat, rows: json?.data?.data || [], err: false };
      } catch {
        return { cat, rows: [], err: true };
      }
    })
  );

  for (const { cat, rows, err } of pageResults) {
    if (err) {
      hadError = true;
      continue;
    }
    fetchedCount += rows.length;

    for (const raw of rows) {
      const category = unstopCategoryMap(cat.key);
      const title = stripHtml(raw.title || '');
      const desc = stripHtml(raw.details || '');

      if (!title || !raw.public_url) {
        rejectedClosedOrInvalid++;
        continue;
      }

      const endIso = raw.regnRequirements?.end_regn_dt || raw.end_date || null;
      if (isExpired(endIso, nowMs)) {
        rejectedClosedOrInvalid++;
        if (prunedSamples.length < 4) {
          prunedSamples.push({
            title,
            source: 'Unstop',
            reason: 'Registration deadline passed',
          });
        }
        continue;
      }

      const hasPaidServices =
        Array.isArray(raw.payment_services) && raw.payment_services.length > 0;
      if (raw.isPaid === true || hasPaidServices || PAID_FEE_REGEX.test(desc)) {
        rejectedPaidCount++;
        if (rejectedSamples.length < 8) {
          rejectedSamples.push({
            title,
            source: 'Unstop',
            category,
            reason: raw.isPaid
              ? 'Marked isPaid=true on Unstop'
              : hasPaidServices
                ? 'Requires paid registration service'
                : 'Mentions non-zero registration fee',
          });
        }
        continue;
      }

      const mode = parseUnstopMode(raw.region, raw.jobDetail);
      const addr = raw.address_with_country_logo || {};
      const firstLoc = Array.isArray(raw.locations) && raw.locations[0] ? raw.locations[0] : {};
      const city = (addr.city || firstLoc.city || '').trim() || null;
      const state = (addr.state || firstLoc.state || '').trim() || null;
      const country = (addr.country?.name || firstLoc.country || 'India').trim();
      const location =
        mode === 'online'
          ? 'Online (Pan-India)'
          : [city, state, country === 'India' ? null : country].filter(Boolean).join(', ') ||
            (mode === 'hybrid' ? 'Hybrid · India' : 'India (In-person)');

      const eligibility = (raw.filters || [])
        .filter((f) => f && f.name)
        .map((f) => stripHtml(f.name))
        .slice(0, 4);

      const tags = [
        ...(raw.tags || []).map((t) => stripHtml(t?.name || '')),
        ...(raw.workfunction || []).map((w) => stripHtml(w?.name || '')),
      ]
        .filter(Boolean)
        .slice(0, 4);

      const minT = Number(raw.regnRequirements?.min_team_size) || 0;
      const maxT = Number(raw.regnRequirements?.max_team_size) || 0;
      const teamSizeLabel =
        minT && maxT
          ? minT === maxT
            ? minT === 1
              ? 'Individual'
              : `Team of ${minT}`
            : `${minT}–${maxT} members`
          : null;

      const reward = formatUnstopReward(raw, category);
      const fullUrl = raw.public_url.startsWith('http')
        ? raw.public_url
        : `https://unstop.com/${raw.public_url.replace(/^\//, '')}`;

      items.push({
        id: `unstop-${raw.id}`,
        title,
        organizer: stripHtml(raw.organisation?.name || 'Unstop Organizer'),
        category,
        mode,
        location,
        city,
        state,
        country,
        source: 'Unstop',
        url: fullUrl,
        logoUrl: raw.logoUrl2 || null,
        entryFee: 0,
        feeVerifiedNote: 'Unstop (formerly Dare2Compete) API confirms isPaid: false (₹0 entry fee)',
        rewardLabel: reward.label,
        rewardValueNumeric: reward.numeric,
        rewardKind: reward.kind,
        deadlineIso: endIso,
        deadlineLabel: formatDeadline(endIso, nowMs),
        startsAtIso: raw.regnRequirements?.start_regn_dt || null,
        teamSizeLabel,
        eligibility: eligibility.length > 0 ? eligibility : ['Students'],
        tags: tags.length > 0 ? [...new Set(tags)] : [category],
        participantsCount: Number(raw.registerCount) || 0,
        description:
          truncate(desc, 240) ||
          `Free-to-enter ${category} hosted by ${stripHtml(raw.organisation?.name || 'verified organizer')} on Unstop.`,
        syncedAtIso: nowIso,
      });
    }
  }

  return {
    items,
    rejectedSamples,
    prunedSamples,
    report: {
      source: 'Unstop',
      status: items.length === 0 ? 'skipped' : hadError ? 'partial' : 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount,
      rejectedClosedOrInvalid,
      note: 'Unstop (formerly Dare2Compete): hackathons, internships, quizzes, competitions & scholarships',
    },
  };
}

async function fetchDevfolio(nowIso, nowMs) {
  const items = [];
  const rejectedSamples = [];
  const prunedSamples = [];
  let fetchedCount = 0;
  let rejectedPaidCount = 0;
  let rejectedClosedOrInvalid = 0;

  try {
    const json = await fetchJson(
      'https://api.devfolio.co/api/hackathons?filter=application_open&page=1&limit=100'
    );
    const rows = json?.result || [];
    fetchedCount = rows.length;

    for (const raw of rows) {
      const setting = raw.hackathon_setting || {};
      const title = stripHtml(raw.name || '');
      const desc = stripHtml(raw.tagline || raw.desc || '');
      const country = String(raw.country || '').trim();
      const isIndia = !country || country.toLowerCase() === 'india';
      const isOnline = Boolean(raw.is_online);

      if (!title || (!isIndia && !isOnline)) {
        rejectedClosedOrInvalid++;
        continue;
      }

      if (setting.paid === true || setting.staking_for_rsvp === true || PAID_FEE_REGEX.test(desc)) {
        rejectedPaidCount++;
        if (rejectedSamples.length < 4) {
          rejectedSamples.push({
            title,
            source: 'Devfolio',
            category: 'hackathon',
            reason: setting.paid
              ? 'Marked paid=true on Devfolio'
              : setting.staking_for_rsvp
                ? 'Requires RSVP staking deposit'
                : 'Mentions paid registration fee',
          });
        }
        continue;
      }

      const endIso = setting.reg_ends_at || raw.ends_at || null;
      if (isExpired(endIso, nowMs)) {
        rejectedClosedOrInvalid++;
        if (prunedSamples.length < 3) {
          prunedSamples.push({ title, source: 'Devfolio', reason: 'Applications closed' });
        }
        continue;
      }

      const mode = setting.is_hybrid ? 'hybrid' : isOnline ? 'online' : 'offline';
      const city = raw.city ? String(raw.city).trim() : null;
      const state = raw.state ? String(raw.state).trim() : null;
      const location =
        mode === 'online'
          ? 'Online (Open to India)'
          : [city, state].filter(Boolean).join(', ') || raw.location || 'India';

      const themes = Array.isArray(raw.themes)
        ? raw.themes.map((t) => stripHtml(t?.name || '')).filter(Boolean).slice(0, 4)
        : [];

      const teamSizeLabel =
        raw.team_min && raw.team_size
          ? raw.team_min === raw.team_size
            ? `${raw.team_size} members`
            : `${raw.team_min}–${raw.team_size} members`
          : null;

      items.push({
        id: `devfolio-${raw.uuid || raw.slug}`,
        title,
        organizer: raw.is_university_hackathon
          ? `${city || 'Campus'} University Hackathon`
          : 'Devfolio Community',
        category: raw.fellowship ? 'fellowship' : 'hackathon',
        mode,
        location,
        city,
        state,
        country: isIndia ? 'India' : country || 'Global',
        source: 'Devfolio',
        url: raw.slug ? `https://${raw.slug}.devfolio.co/` : raw.uri || 'https://devfolio.co/hackathons',
        logoUrl: setting.logo || raw.favicon || null,
        // Devfolio cover_img PNGs are 2-3MB and frequently time out; use fast reliable logo unless small
        coverUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'Devfolio API confirms paid: false & no RSVP staking',
        rewardLabel: 'Prizes & swag (see page)',
        rewardValueNumeric: 0,
        rewardKind: 'prize',
        deadlineIso: endIso,
        deadlineLabel: formatDeadline(endIso, nowMs),
        startsAtIso: raw.starts_at || null,
        teamSizeLabel,
        eligibility: raw.is_university_hackathon ? ['University Students'] : ['Open to Builders'],
        tags: themes.length > 0 ? themes : ['Hackathon'],
        participantsCount: Number(raw.participants_count) || 0,
        description: truncate(desc, 240) || `${mode === 'online' ? 'Online' : 'In-person'} student hackathon on Devfolio.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Devfolio',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples,
    prunedSamples,
    report: {
      source: 'Devfolio',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount,
      rejectedClosedOrInvalid,
      note: 'India-hosted & open online student hackathons',
    },
  };
}

async function fetchDevpost(nowIso, nowMs) {
  const items = [];
  const prunedSamples = [];
  let fetchedCount = 0;
  let rejectedPaidCount = 0;
  let rejectedClosedOrInvalid = 0;

  try {
    const json = await fetchJson(
      'https://devpost.com/api/hackathons?open_to[]=public&status[]=open&per_page=40'
    );
    const rows = json?.hackathons || [];
    fetchedCount = rows.length;

    for (const raw of rows) {
      const title = stripHtml(raw.title || '');
      const loc = raw.displayed_location?.location || 'Online';
      if (!title || !raw.url || !String(loc).toLowerCase().includes('online')) {
        rejectedClosedOrInvalid++;
        continue;
      }
      if (raw.invite_only === true) {
        rejectedPaidCount++;
        continue;
      }

      const cleanPrize = stripHtml(raw.prize_amount || '');
      const numMatch = cleanPrize.replace(/,/g, '').match(/[\d.]+/);
      const rawAmount = numMatch ? Number(numMatch[0]) : 0;
      const isUsd = cleanPrize.includes('$');
      const rewardValueNumeric = rawAmount > 0 ? (isUsd ? rawAmount * 84 : rawAmount) : 0;

      let deadlineIso = null;
      if (raw.submission_period_dates) {
        const parts = String(raw.submission_period_dates).split('-');
        const endPart = parts[parts.length - 1]?.trim();
        if (endPart) {
          const parsed = new Date(endPart);
          if (!Number.isNaN(parsed.getTime())) deadlineIso = parsed.toISOString();
        }
      }

      if (isExpired(deadlineIso, nowMs)) {
        rejectedClosedOrInvalid++;
        if (prunedSamples.length < 2) {
          prunedSamples.push({ title, source: 'Devpost', reason: 'Submission window ended' });
        }
        continue;
      }

      items.push({
        id: `devpost-${raw.id}`,
        title,
        organizer: stripHtml(raw.organization_name || 'Devpost Organizer'),
        category: 'hackathon',
        mode: 'online',
        location: 'Online (Global · Open to India)',
        city: null,
        state: null,
        country: 'Global',
        source: 'Devpost',
        url: raw.url,
        logoUrl: raw.thumbnail_url
          ? raw.thumbnail_url.startsWith('//')
            ? `https:${raw.thumbnail_url}`
            : raw.thumbnail_url
          : null,
        coverUrl: raw.thumbnail_url
          ? (raw.thumbnail_url.startsWith('//') ? `https:${raw.thumbnail_url}` : raw.thumbnail_url).replace(
              'medium_square',
              'original'
            )
          : null,
        entryFee: 0,
        feeVerifiedNote: 'Devpost open-to-public online hackathon (free to enter)',
        rewardLabel: rawAmount > 0 ? `${cleanPrize.replace(/\s+/g, ' ').trim()} prizes` : 'See official details',
        rewardValueNumeric,
        rewardKind: rawAmount > 0 ? 'prize' : 'unknown',
        deadlineIso,
        deadlineLabel: raw.time_left_to_submission || formatDeadline(deadlineIso, nowMs),
        startsAtIso: null,
        teamSizeLabel: 'Solo or team',
        eligibility: ['Open to Public', 'Global Online'],
        tags: (raw.themes || []).map((t) => stripHtml(t?.name || '')).filter(Boolean).slice(0, 4),
        participantsCount: Number(raw.registrations_count) || 0,
        description: `Global online hackathon by ${stripHtml(raw.organization_name || 'verified sponsor')} on Devpost. Window: ${raw.submission_period_dates || 'Open now'}.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Devpost',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples,
    report: {
      source: 'Devpost',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount,
      rejectedClosedOrInvalid,
      note: 'Open-to-public global online hackathons',
    },
  };
}

async function fetchInternshala(nowIso) {
  const items = [];
  let fetchedCount = 0;

  try {
    const urls = [
      'https://internshala.com/internships/work-from-home-internships/',
      'https://internshala.com/internships/computer-science-internship/',
      'https://internshala.com/internships/web-development-internship/',
      'https://internshala.com/internships/data-science-internship/',
      'https://internshala.com/internships/ui-ux-design-internship/',
      'https://internshala.com/internships/',
    ];

    const pages = await Promise.all(
      urls.map(async (pageUrl) => {
        try {
          const res = await fetch(pageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; ZeroFeeIndia-DailySync/2.0)',
              Accept: 'text/html',
            },
            signal: AbortSignal.timeout(12000),
          });
          if (!res.ok) return { pageUrl, html: '' };
          return { pageUrl, html: await res.text() };
        } catch {
          return { pageUrl, html: '' };
        }
      })
    );

    const seen = new Set();
    for (const { pageUrl, html } of pages) {
      if (!html) continue;
      const chunks = html.split('id="individual_internship_');

      for (let i = 1; i < chunks.length; i++) {
        const block = chunks[i].slice(0, 4800);
        const id = block.match(/^(\d+)/)?.[1];
        const href = block.match(/href="(\/internship\/detail\/[^"]+)"/)?.[1];
        const title = stripHtml(block.match(/class="job-title-href"[^>]*>([\s\S]*?)<\/a>/)?.[1] || '');
        const company = stripHtml(block.match(/class="company-name"[^>]*>([\s\S]*?)<\/p>/)?.[1] || '');
        const locRaw = stripHtml(block.match(/class="row-1-item locations"[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1] || 'India');
        const stipendMatch =
          block.match(/class=['"]stipend['"][^>]*>([\s\S]*?)<\/span>/i) ||
          block.match(/(₹\s?[\d,]+(?:\s*[-–]\s*[\d,]+)?\s*\/?\s*(?:month|week)|Unpaid)/i);
        const duration = stripHtml(block.match(/ic-16-calendar[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1] || '');

        if (!id || !href || !title || seen.has(id)) continue;
        seen.add(id);
        fetchedCount++;

        const isWfh = /work\s*from\s*home|remote/i.test(locRaw) || pageUrl.includes('work-from-home');
        const isHybrid = /hybrid/i.test(locRaw);
        const mode = isHybrid ? 'hybrid' : isWfh ? 'online' : 'offline';
        const firstCity = !isWfh && locRaw ? locRaw.split(',')[0].replace(/\(hybrid\)/i, '').trim() : null;

        const stipendRaw = stripHtml(stipendMatch?.[1] || '');
        const isUnpaid = /unpaid/i.test(stipendRaw);
        const nums = stipendRaw.replace(/,/g, '').match(/(\d{3,6})/g);
        const maxNum = nums ? Math.max(...nums.map(Number)) : 0;

        items.push({
          id: `internshala-${id}`,
          title: `${title} Internship`,
          organizer: company || 'Internshala Employer',
          category: 'internship',
          mode,
          location: isWfh ? 'Work from Home (India)' : locRaw || 'India',
          city: firstCity,
          state: null,
          country: 'India',
          source: 'Internshala',
          url: `https://internshala.com${href}`,
          logoUrl: null,
          entryFee: 0,
          feeVerifiedNote: 'Applying on Internshala is ₹0 free for students',
          rewardLabel: isUnpaid ? 'Unpaid · Certificate' : stipendRaw || 'Stipend (see listing)',
          rewardValueNumeric: isUnpaid ? 0 : maxNum,
          rewardKind: isUnpaid ? 'certificate' : maxNum > 0 ? 'stipend' : 'unknown',
          deadlineIso: null,
          deadlineLabel: duration ? `Open · ${duration}` : 'Actively hiring',
          startsAtIso: null,
          teamSizeLabel: 'Individual',
          eligibility: ['College Students', 'Freshers'],
          tags: [mode === 'online' ? 'Work from Home' : 'In-Office', duration || 'Internship'].filter(Boolean),
          participantsCount: 0,
          description: `Free-to-apply internship at ${company || 'a verified company'} via Internshala${duration ? ` (${duration})` : ''}. Location: ${isWfh ? 'Remote' : locRaw}.`,
          syncedAtIso: nowIso,
        });

        if (items.length >= 90) break;
      }
      if (items.length >= 90) break;
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Internshala',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'Internshala',
      status: items.length > 0 ? 'ok' : 'skipped',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'WFH, Computer Science & general Indian internships',
    },
  };
}

async function fetchHackerEarth(nowIso, nowMs) {
  const items = [];
  const prunedSamples = [];
  let fetchedCount = 0;
  let rejectedClosedOrInvalid = 0;

  try {
    const json = await fetchJson('https://www.hackerearth.com/chrome-extension/events/');
    const rows = Array.isArray(json?.response) ? json.response : [];
    fetchedCount = rows.length;

    for (const raw of rows) {
      const title = stripHtml(raw.title || '');
      const url = raw.url || raw.subscribe;
      if (!title || !url) {
        rejectedClosedOrInvalid++;
        continue;
      }
      const endIso = raw.end_utc_tz ? new Date(raw.end_utc_tz).toISOString() : null;
      const startIso = raw.start_utc_tz ? new Date(raw.start_utc_tz).toISOString() : null;
      if (isExpired(endIso, nowMs)) {
        rejectedClosedOrInvalid++;
        if (prunedSamples.length < 2) {
          prunedSamples.push({ title, source: 'HackerEarth', reason: 'Challenge ended' });
        }
        continue;
      }

      const isHackathon = /hackathon/i.test(url) || /hackathon/i.test(raw.challenge_type || '');
      items.push({
        id: `hackerearth-${title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32)}`,
        title,
        organizer: 'HackerEarth',
        category: isHackathon ? 'hackathon' : 'competition',
        mode: 'online',
        location: 'Online (Global · Open to India)',
        city: null,
        state: null,
        country: 'Global',
        source: 'HackerEarth',
        url,
        logoUrl: raw.thumbnail || null,
        coverUrl: raw.cover_image || raw.thumbnail || null,
        entryFee: 0,
        feeVerifiedNote: 'HackerEarth public challenges & hackathons are free to enter',
        rewardLabel: 'See official details',
        rewardValueNumeric: 0,
        rewardKind: 'prize',
        deadlineIso: endIso,
        deadlineLabel: formatDeadline(endIso, nowMs),
        startsAtIso: startIso,
        teamSizeLabel: isHackathon ? 'Solo or team' : 'Individual',
        eligibility: raw.college ? ['College Students'] : ['Open to All Developers'],
        tags: [raw.challenge_type || (isHackathon ? 'Hackathon' : 'Coding Challenge'), 'Online'].slice(0, 3),
        participantsCount: 0,
        description: truncate(stripHtml(raw.description || ''), 240) || `Free online ${isHackathon ? 'hackathon' : 'challenge'} on HackerEarth.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'HackerEarth',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples,
    report: {
      source: 'HackerEarth',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid,
      note: 'Public hackathons & monthly hiring challenges',
    },
  };
}

async function fetchCodeChef(nowIso, nowMs) {
  const items = [];
  let fetchedCount = 0;

  try {
    const json = await fetchJson(
      'https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all'
    );
    const future = Array.isArray(json?.future_contests) ? json.future_contests : [];
    const present = Array.isArray(json?.present_contests) ? json.present_contests : [];
    const rows = [...present, ...future].slice(0, 10);
    fetchedCount = rows.length;

    for (const raw of rows) {
      const title = stripHtml(raw.contest_name || '');
      const code = raw.contest_code;
      if (!title || !code) continue;
      const startIso = raw.contest_start_date_iso || null;
      const endIso = raw.contest_end_date_iso || null;
      if (isExpired(endIso, nowMs)) continue;

      items.push({
        id: `codechef-${code}`,
        title: `CodeChef ${title}`,
        organizer: 'CodeChef',
        category: 'competition',
        mode: 'online',
        location: 'Online (Pan-India & Global)',
        city: null,
        state: null,
        country: 'India',
        source: 'CodeChef',
        url: `https://www.codechef.com/${code}`,
        logoUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'CodeChef rated contests are ₹0 free for all students',
        rewardLabel: 'Ratings & prizes (see contest)',
        rewardValueNumeric: 0,
        rewardKind: 'certificate',
        deadlineIso: endIso || startIso,
        deadlineLabel: formatStartDate(startIso, nowMs),
        startsAtIso: startIso,
        teamSizeLabel: 'Individual',
        eligibility: ['Students', 'Competitive Programmers'],
        tags: ['Competitive Coding', raw.contest_duration ? `${raw.contest_duration} min` : 'Rated'],
        participantsCount: Number(raw.distinct_users) || 0,
        description: `Upcoming free rated competitive programming round on CodeChef (${code}). Duration: ${raw.contest_duration || '120'} minutes.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'CodeChef',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'CodeChef',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Upcoming free rated Starters & contests',
    },
  };
}

async function fetchCodeforces(nowIso, nowMs) {
  const items = [];
  let fetchedCount = 0;

  try {
    const json = await fetchJson('https://codeforces.com/api/contest.list?gym=false');
    const all = Array.isArray(json?.result) ? json.result : [];
    const upcoming = all.filter((c) => c.phase === 'BEFORE' || c.phase === 'CODING').slice(0, 8);
    fetchedCount = upcoming.length;

    for (const raw of upcoming) {
      const startIso = raw.startTimeSeconds ? new Date(raw.startTimeSeconds * 1000).toISOString() : null;
      const endIso =
        raw.startTimeSeconds && raw.durationSeconds
          ? new Date((raw.startTimeSeconds + raw.durationSeconds) * 1000).toISOString()
          : null;
      if (isExpired(endIso, nowMs)) continue;

      items.push({
        id: `codeforces-${raw.id}`,
        title: stripHtml(raw.name || 'Codeforces Round'),
        organizer: 'Codeforces',
        category: 'competition',
        mode: 'online',
        location: 'Online (Global · Open to India)',
        city: null,
        state: null,
        country: 'Global',
        source: 'Codeforces',
        url: `https://codeforces.com/contest/${raw.id}`,
        logoUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'Codeforces rated rounds are always free to enter',
        rewardLabel: 'Global rating & rank',
        rewardValueNumeric: 0,
        rewardKind: 'certificate',
        deadlineIso: endIso || startIso,
        deadlineLabel: formatStartDate(startIso, nowMs),
        startsAtIso: startIso,
        teamSizeLabel: raw.type === 'ICPC' ? 'Individual / ICPC-style' : 'Individual',
        eligibility: ['Open to All Coders'],
        tags: ['Competitive Coding', raw.type || 'Rated', `${Math.round((raw.durationSeconds || 7200) / 60)} min`],
        participantsCount: 0,
        description: `Upcoming free ${raw.type || 'CF'} competitive programming contest on Codeforces. Duration: ${Math.round((raw.durationSeconds || 7200) / 60)} minutes.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Codeforces',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'Codeforces',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Upcoming free rated Div. 1/2/3 & Educational rounds',
    },
  };
}

async function fetchLeetCode(nowIso, nowMs) {
  const items = [];
  let fetchedCount = 0;

  try {
    const json = await fetchJson('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: '{ allContests { title titleSlug startTime duration } }',
      }),
    });
    const nowSec = Math.floor(nowMs / 1000);
    const upcoming = (json?.data?.allContests || [])
      .filter((c) => c.startTime + (c.duration || 5400) > nowSec)
      .sort((a, b) => a.startTime - b.startTime)
      .slice(0, 6);
    fetchedCount = upcoming.length;

    for (const raw of upcoming) {
      const startIso = new Date(raw.startTime * 1000).toISOString();
      const endIso = new Date((raw.startTime + (raw.duration || 5400)) * 1000).toISOString();
      items.push({
        id: `leetcode-${raw.titleSlug}`,
        title: `LeetCode ${stripHtml(raw.title || '')}`,
        organizer: 'LeetCode',
        category: 'competition',
        mode: 'online',
        location: 'Online (Global · Open to India)',
        city: null,
        state: null,
        country: 'Global',
        source: 'LeetCode',
        url: `https://leetcode.com/contest/${raw.titleSlug}/`,
        logoUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'LeetCode Weekly & Biweekly contests are 100% free',
        rewardLabel: 'Rating & LeetCoins',
        rewardValueNumeric: 0,
        rewardKind: 'certificate',
        deadlineIso: endIso,
        deadlineLabel: formatStartDate(startIso, nowMs),
        startsAtIso: startIso,
        teamSizeLabel: 'Individual',
        eligibility: ['Students', 'Interview Prep'],
        tags: ['DSA & Coding', `${Math.round((raw.duration || 5400) / 60)} min`],
        participantsCount: 0,
        description: `Upcoming free coding contest on LeetCode to practice timed DSA problems and build global rating.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'LeetCode',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'LeetCode',
      status: 'ok',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Upcoming free Weekly & Biweekly contests',
    },
  };
}

async function fetchAtCoder(nowIso, nowMs) {
  const items = [];
  let fetchedCount = 0;

  try {
    const res = await fetch('https://atcoder.jp/contests/', {
      headers: {
        'User-Agent': 'HackStation-DailySync/3.0',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const tbl = html.split('id="contest-table-upcoming"')[1]?.split('</table>')[0] || '';
    const rows = tbl.match(/<tr>[\s\S]*?<\/tr>/g) || [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const timeRaw = row.match(/<time[^>]*>([\s\S]*?)<\/time>/)?.[1] || '';
      const linkMatch = row.match(/<a[^>]+href="(\/contests\/[^"]+)"[^>]*>([^<]+)<\/a>/);
      if (!linkMatch) continue;
      const href = linkMatch[1];
      const title = stripHtml(linkMatch[2]);
      const slug = href.split('/').pop();
      const parsedTime = timeRaw ? new Date(timeRaw.replace(' ', 'T').replace('+0900', '+09:00')) : null;
      const startIso = parsedTime && !Number.isNaN(parsedTime.getTime()) ? parsedTime.toISOString() : null;
      if (isExpired(startIso, nowMs, 0)) continue;
      fetchedCount++;

      items.push({
        id: `atcoder-${slug}`,
        title,
        organizer: 'AtCoder',
        category: 'competition',
        mode: 'online',
        location: 'Online (Global · Open to India)',
        city: null,
        state: null,
        country: 'Global',
        source: 'AtCoder',
        url: `https://atcoder.jp${href}`,
        logoUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'AtCoder Beginner/Regular/Grand contests are free to enter',
        rewardLabel: 'Global rating & rank',
        rewardValueNumeric: 0,
        rewardKind: 'certificate',
        deadlineIso: startIso,
        deadlineLabel: formatStartDate(startIso, nowMs),
        startsAtIso: startIso,
        teamSizeLabel: 'Individual',
        eligibility: ['Students', 'Competitive Programmers'],
        tags: ['Competitive Coding', 'AtCoder', 'Online'],
        participantsCount: 0,
        description: `Upcoming free rated competitive programming contest on AtCoder (${slug}).`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'AtCoder',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'AtCoder',
      status: items.length > 0 ? 'ok' : 'skipped',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Upcoming free rated Beginner/Regular/Grand contests',
    },
  };
}

async function fetchRemotive(nowIso) {
  const items = [];
  let fetchedCount = 0;

  try {
    const json = await fetchJson('https://remotive.com/api/remote-jobs?limit=30&search=intern');
    const rows = Array.isArray(json?.jobs) ? json.jobs : [];
    fetchedCount = rows.length;

    for (const raw of rows) {
      const title = stripHtml(raw.title || '');
      const url = raw.url;
      if (!title || !url || !/intern/i.test(title)) continue;

      items.push({
        id: `remotive-${raw.id}`,
        title,
        organizer: stripHtml(raw.company_name || 'Remotive Employer'),
        category: 'internship',
        mode: 'online',
        location: raw.candidate_required_location || 'Remote (Worldwide)',
        city: null,
        state: null,
        country: 'Global',
        source: 'Remotive',
        url,
        logoUrl: raw.company_logo || null,
        entryFee: 0,
        feeVerifiedNote: 'Applying on Remotive is free for candidates',
        rewardLabel: stripHtml(raw.salary || '') || 'Paid / See listing',
        rewardValueNumeric: 0,
        rewardKind: 'stipend',
        deadlineIso: null,
        deadlineLabel: 'Actively hiring',
        startsAtIso: raw.publication_date || null,
        teamSizeLabel: 'Individual',
        eligibility: ['Students', 'Remote Applicants'],
        tags: ['Remote Internship', raw.category || 'Tech'].slice(0, 3),
        participantsCount: 0,
        description: truncate(stripHtml(raw.description || ''), 240) || `Remote internship at ${stripHtml(raw.company_name || 'verified company')} on Remotive.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Remotive',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'Remotive',
      status: items.length > 0 ? 'ok' : 'skipped',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Open global remote internships',
    },
  };
}

async function fetchArbeitnow(nowIso) {
  const items = [];
  let fetchedCount = 0;

  try {
    const json = await fetchJson('https://www.arbeitnow.com/api/job-board-api');
    const all = Array.isArray(json?.data) ? json.data : [];
    const interns = all.filter((x) => /\bintern(ship)?\b/i.test(x.title || '')).slice(0, 20);
    fetchedCount = interns.length;

    for (const raw of interns) {
      const title = stripHtml(raw.title || '');
      const url = raw.url;
      if (!title || !url) continue;

      items.push({
        id: `arbeitnow-${String(raw.slug || title).slice(0, 36)}`,
        title,
        organizer: stripHtml(raw.company_name || 'Arbeitnow Employer'),
        category: 'internship',
        mode: raw.remote ? 'online' : 'offline',
        location: raw.remote ? 'Remote (International)' : stripHtml(raw.location || 'International'),
        city: raw.remote ? null : stripHtml(raw.location || ''),
        state: null,
        country: 'Global',
        source: 'Arbeitnow',
        url,
        logoUrl: null,
        entryFee: 0,
        feeVerifiedNote: 'Applying on Arbeitnow is free for applicants',
        rewardLabel: 'See official listing',
        rewardValueNumeric: 0,
        rewardKind: 'stipend',
        deadlineIso: null,
        deadlineLabel: 'Actively hiring',
        startsAtIso: raw.created_at ? new Date(raw.created_at * 1000).toISOString() : null,
        teamSizeLabel: 'Individual',
        eligibility: ['Students', 'International'],
        tags: [...(Array.isArray(raw.tags) ? raw.tags.slice(0, 2) : []), raw.remote ? 'Remote' : 'Internship'],
        participantsCount: 0,
        description: truncate(stripHtml(raw.description || ''), 240) || `Internship opening at ${stripHtml(raw.company_name || 'verified employer')} via Arbeitnow.`,
        syncedAtIso: nowIso,
      });
    }
  } catch (err) {
    return {
      items: [],
      rejectedSamples: [],
      prunedSamples: [],
      report: {
        source: 'Arbeitnow',
        status: 'skipped',
        fetchedCount: 0,
        keptFreeCount: 0,
        rejectedPaidCount: 0,
        rejectedClosedOrInvalid: 0,
        note: err.message,
      },
    };
  }

  return {
    items,
    rejectedSamples: [],
    prunedSamples: [],
    report: {
      source: 'Arbeitnow',
      status: items.length > 0 ? 'ok' : 'skipped',
      fetchedCount,
      keptFreeCount: items.length,
      rejectedPaidCount: 0,
      rejectedClosedOrInvalid: 0,
      note: 'Open international & remote internships',
    },
  };
}

/**
 * AI-powered fee & expired-deadline audit & auto-deletion pass.
 * Activates automatically when GEMINI_API_KEY or OPENAI_API_KEY is configured.
 * Scans in parallel batches and flags BOTH paid/hidden-fee items AND closed/expired items for deletion.
 * Falls back gracefully to full-coverage deterministic heuristic auditing when no key is set.
 */
async function runAiFeeAudit(items, nowIso) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const todayStr = nowIso.slice(0, 10);

  // Build up to 4 batches of 120 items each (480 max per LLM pass so Vercel finishes fast)
  const batchSize = 120;
  const maxItems = Math.min(items.length, 480);
  const batches = [];
  for (let i = 0; i < maxItems; i += batchSize) {
    batches.push(
      items.slice(i, i + batchSize).map((it) => ({
        id: it.id,
        title: it.title,
        deadline: it.deadlineIso || it.deadlineLabel,
        desc: (it.description || '').slice(0, 140),
      }))
    );
  }

  if (geminiKey) {
    try {
      const batchResults = await Promise.all(
        batches.map(async (batch) => {
          const prompt = `Today is ${todayStr} (UTC). Audit these student opportunity listings.
Delete any listing that EITHER:
1. Requires a mandatory registration fee, entry fee, paid ticket, pass purchase, or deposit from students (paidIds).
2. Clearly has a completed/expired deadline or states registrations/applications are closed or the event has ended (expiredIds).
Note: prizes, stipends, "free entry", "no fee", and future deadlines are VALID — do NOT flag them.
Return STRICT JSON: {"paidIds": [], "expiredIds": []}.
Listings: ${JSON.stringify(batch)}`;
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: 'application/json', temperature: 0 },
              }),
              signal: AbortSignal.timeout(12000),
            }
          );
          if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            return { paidIds: parsed, expiredIds: [] };
          }
          return {
            paidIds: Array.isArray(parsed.paidIds) ? parsed.paidIds : [],
            expiredIds: Array.isArray(parsed.expiredIds) ? parsed.expiredIds : [],
          };
        })
      );
      const flaggedSet = new Set();
      const expiredSet = new Set();
      for (const r of batchResults) {
        r.paidIds.forEach((id) => flaggedSet.add(id));
        r.expiredIds.forEach((id) => expiredSet.add(id));
      }
      return {
        aiMode: 'gemini',
        auditedCount: maxItems,
        flaggedSet,
        expiredSet,
        aiNote: `Gemini 2.0 Flash audited ${maxItems} listings for hidden fees & expired deadlines`,
      };
    } catch {
      // Fallback below
    }
  }

  if (openaiKey) {
    try {
      const batchResults = await Promise.all(
        batches.map(async (batch) => {
          const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${openaiKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              temperature: 0,
              response_format: { type: 'json_object' },
              messages: [
                {
                  role: 'system',
                  content: `Today is ${todayStr} (UTC). Identify student listings that require a mandatory fee/ticket/deposit (paidIds) OR whose registration deadline has passed / states closed/ended (expiredIds). Never flag prizes, stipends, or "free entry". Return JSON: {"paidIds": [], "expiredIds": []}.`,
                },
                { role: 'user', content: JSON.stringify(batch) },
              ],
            }),
            signal: AbortSignal.timeout(12000),
          });
          if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
          const data = await res.json();
          const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
          return {
            paidIds: Array.isArray(parsed.paidIds)
              ? parsed.paidIds
              : Array.isArray(parsed.flaggedIds)
                ? parsed.flaggedIds
                : [],
            expiredIds: Array.isArray(parsed.expiredIds) ? parsed.expiredIds : [],
          };
        })
      );
      const flaggedSet = new Set();
      const expiredSet = new Set();
      for (const r of batchResults) {
        r.paidIds.forEach((id) => flaggedSet.add(id));
        r.expiredIds.forEach((id) => expiredSet.add(id));
      }
      return {
        aiMode: 'openai',
        auditedCount: maxItems,
        flaggedSet,
        expiredSet,
        aiNote: `OpenAI gpt-4o-mini audited ${maxItems} listings for hidden fees & expired deadlines`,
      };
    } catch {
      // Fallback below
    }
  }

  return {
    aiMode: 'heuristic',
    auditedCount: items.length,
    flaggedSet: new Set(),
    expiredSet: new Set(),
    aiNote: 'Rule-based ₹0 fee & completed-deadline auto-deletion active (add GEMINI_API_KEY in Vercel env for LLM deep-audit)',
  };
}

function deduplicate(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const orgKey = item.organizer.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
    const titleKey = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
    const key = `${titleKey}::${orgKey}::${item.source}`;
    if (seen.has(key) || seen.has(item.url)) continue;
    seen.add(key);
    seen.add(item.url);
    out.push(item);
  }
  return out;
}

/**
 * Enrich Unstop items with official wide cover banners from `/api/public/competition/{id}`.
 * Reuses cached coverUrl from previousItems so daily sync & serverless edge refresh stay fast.
 */
async function enrichUnstopCovers(items, previousById, maxFetch = 150) {
  const candidates = [];
  for (const item of items) {
    if (item.source !== 'Unstop') continue;
    const prev = previousById.get(item.id);
    if (prev?.coverUrl) {
      item.coverUrl = prev.coverUrl;
      continue;
    }
    if (
      item.category === 'hackathon' ||
      item.category === 'internship' ||
      item.category === 'quiz' ||
      item.category === 'competition'
    ) {
      candidates.push(item);
    }
  }
  const toFetch = candidates.slice(0, maxFetch);
  const concurrency = 12;
  let idx = 0;

  async function worker() {
    while (idx < toFetch.length) {
      const item = toFetch[idx++];
      const numericId = String(item.id).replace(/^unstop-/, '');
      if (!/^\d+$/.test(numericId)) continue;
      try {
        const res = await fetch(`https://unstop.com/api/public/competition/${numericId}`, {
          headers: { Accept: 'application/json', 'User-Agent': 'HackStation-DailySync/3.0' },
          signal: AbortSignal.timeout(5500),
        });
        if (!res.ok) continue;
        const json = await res.json();
        const comp = json?.data?.competition || {};
        const banner =
          comp.banner_mobile?.image_url ||
          comp.banner?.image_url ||
          (Array.isArray(comp.fullbannerimages) && comp.fullbannerimages[0]?.image_url) ||
          (Array.isArray(comp.MobilecarouselImages) && comp.MobilecarouselImages[0]?.image_url) ||
          null;
        if (banner && typeof banner === 'string' && banner.startsWith('http')) {
          item.coverUrl = banner;
        }
      } catch {
        // Non-fatal: card cleanly falls back to logo/signboard
      }
    }
  }

  if (toFetch.length > 0) {
    await Promise.all(Array.from({ length: Math.min(concurrency, toFetch.length) }, worker));
  }
}

export async function runSync({ previousItems = [], flagshipCount = 24, enrichCovers = true } = {}) {
  const now = new Date();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();

  const previousBySource = {};
  const previousById = new Map();
  for (const item of previousItems) {
    if (!previousBySource[item.source]) previousBySource[item.source] = [];
    previousBySource[item.source].push(item);
    previousById.set(item.id, item);
  }

  const results = await Promise.all([
    fetchUnstop(nowIso, nowMs),
    fetchDevfolio(nowIso, nowMs),
    fetchDevpost(nowIso, nowMs),
    fetchInternshala(nowIso),
    fetchHackerEarth(nowIso, nowMs),
    fetchCodeChef(nowIso, nowMs),
    fetchCodeforces(nowIso, nowMs),
    fetchLeetCode(nowIso, nowMs),
    fetchAtCoder(nowIso, nowMs),
    fetchRemotive(nowIso),
    fetchArbeitnow(nowIso),
  ]);

  let combined = [];
  const sourceReports = [];
  const rejectedPaidSamples = [];
  const prunedSamples = [];
  let totalPaidFilteredOut = 0;
  let prunedExpiredCount = 0;

  for (const res of results) {
    if (res.items.length > 0) {
      combined.push(...res.items);
    } else if (previousBySource[res.report.source]?.length) {
      // Retain only still-open previous items if source is temporarily unreachable
      const stillOpen = previousBySource[res.report.source].filter(
        (it) => !isExpired(it.deadlineIso, nowMs)
      );
      combined.push(...stillOpen);
      res.report.note = `Retained ${stillOpen.length} active cached items (${res.report.note || 'source unreachable'})`;
    }
    sourceReports.push(res.report);
    totalPaidFilteredOut += res.report.rejectedPaidCount;
    prunedExpiredCount += res.report.rejectedClosedOrInvalid;
    rejectedPaidSamples.push(...res.rejectedSamples);
    prunedSamples.push(...(res.prunedSamples || []));
  }

  // Deduplicate + strict expiry/closed-text prune + strict ₹0 fee gate
  combined = deduplicate(combined).filter((item) => {
    if (item.entryFee !== 0) {
      totalPaidFilteredOut++;
      return false;
    }
    if (PAID_FEE_REGEX.test(item.description || '') || PAID_FEE_REGEX.test(item.title || '')) {
      totalPaidFilteredOut++;
      if (rejectedSamples.length < 12) {
        rejectedSamples.push({
          title: item.title,
          source: item.source,
          category: item.category,
          reason: 'Blocked by strict ₹0 fee filter',
        });
      }
      return false;
    }
    if (isExpired(item.deadlineIso, nowMs) || CLOSED_TEXT_REGEX.test(item.description || '')) {
      prunedExpiredCount++;
      if (prunedSamples.length < 10) {
        prunedSamples.push({
          title: item.title,
          source: item.source,
          reason: 'Deadline completed or marked closed',
        });
      }
      return false;
    }
    return true;
  });

  // AI fee & completed-deadline auto-deletion pass
  const aiAudit = await runAiFeeAudit(combined, nowIso);
  if (aiAudit.flaggedSet.size > 0 || aiAudit.expiredSet.size > 0) {
    combined = combined.filter((item) => {
      if (aiAudit.flaggedSet.has(item.id)) {
        totalPaidFilteredOut++;
        rejectedPaidSamples.push({
          title: item.title,
          source: item.source,
          category: item.category,
          reason: `Deleted by AI (${aiAudit.aiMode}) — hidden entry fee detected`,
        });
        return false;
      }
      if (aiAudit.expiredSet.has(item.id)) {
        prunedExpiredCount++;
        prunedSamples.push({
          title: item.title,
          source: item.source,
          reason: `Deleted by AI (${aiAudit.aiMode}) — deadline completed/closed`,
        });
        return false;
      }
      return true;
    });
  }

  // Enrich official cover banners for Unstop listings (full batch in CLI/Actions, fast cap on edge)
  await enrichUnstopCovers(combined, previousById, enrichCovers ? 450 : 0);

  // Also count previously stored items that have now expired and were pruned out
  const currentIds = new Set(combined.map((i) => i.id));
  for (const prev of previousItems) {
    if (!currentIds.has(prev.id) && isExpired(prev.deadlineIso, nowMs)) {
      if (prunedSamples.length < 10) {
        prunedSamples.push({
          title: prev.title,
          source: prev.source,
          reason: 'Auto-deleted after registration closed',
        });
      }
    }
  }

  // Sort: closing soon first, then popularity
  combined.sort((a, b) => {
    const aT = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
    const bT = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
    const aFuture = aT >= nowMs ? aT : Number.POSITIVE_INFINITY;
    const bFuture = bT >= nowMs ? bT : Number.POSITIVE_INFINITY;
    if (aFuture !== bFuture) return aFuture - bFuture;
    return (b.participantsCount || 0) - (a.participantsCount || 0);
  });

  const byCategory = { hackathon: 0, internship: 0, quiz: 0, competition: 0, fellowship: 0 };
  const byMode = { online: 0, offline: 0, hybrid: 0 };
  const bySource = {};

  for (const item of combined) {
    byCategory[item.category] = (byCategory[item.category] || 0) + 1;
    byMode[item.mode] = (byMode[item.mode] || 0) + 1;
    bySource[item.source] = (bySource[item.source] || 0) + 1;
  }

  const nextDay = new Date(now);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  nextDay.setUTCHours(0, 0, 0, 0);

  const meta = {
    lastSyncedIso: nowIso,
    nextScheduledUtc: nextDay.toISOString(),
    scheduleLabel: 'Daily at 05:30 IST (00:00 UTC) + auto-prune on visit',
    totalFreeOpportunities: combined.length,
    totalPaidFilteredOut,
    prunedExpiredCount,
    prunedSamples: prunedSamples.slice(0, 10),
    aiMode: aiAudit.aiMode,
    aiAuditedCount: aiAudit.auditedCount,
    aiFlaggedPaidCount: aiAudit.flaggedSet.size,
    aiNote: aiAudit.aiNote,
    byCategory,
    byMode,
    bySource,
    sourceReports,
    rejectedPaidSamples: rejectedPaidSamples.slice(0, 12),
    flagshipCount,
  };

  return { opportunities: combined, meta };
}
