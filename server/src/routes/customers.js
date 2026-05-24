const express = require('express');
const { customerProfiles } = require('../data/customers');
const { sendCampaign, recentCampaigns } = require('../services/outreach');

const router = express.Router();

// GET /api/customers/stats  — must come before /:phoneNumber
router.get('/stats', (req, res) => {
  const profiles = [...customerProfiles.values()];
  const now      = Date.now();
  const dayAgo   = now - 24 * 60 * 60 * 1000;

  const byLanguage  = { english: 0, luganda: 0, swahili: 0 };
  const bySentiment = { positive: 0, neutral: 0, frustrated: 0 };
  const byTag       = {};
  let totalScore    = 0;
  let outreachToday = 0;

  for (const p of profiles) {
    byLanguage[p.language]   = (byLanguage[p.language] || 0) + 1;
    bySentiment[p.sentiment] = (bySentiment[p.sentiment] || 0) + 1;
    totalScore += p.engagementScore;
    for (const tag of p.tags) {
      byTag[tag] = (byTag[tag] || 0) + 1;
    }
    outreachToday += p.outreachHistory.filter((h) => new Date(h.sentAt).getTime() > dayAgo).length;
  }

  res.json({
    total: profiles.length,
    byLanguage,
    bySentiment,
    byTag,
    avgEngagementScore: profiles.length ? Math.round(totalScore / profiles.length) : 0,
    outreachSentToday: outreachToday,
  });
});

// GET /api/customers/campaigns — must come before /:phoneNumber
router.get('/campaigns', (_req, res) => {
  res.json(recentCampaigns);
});

// GET /api/customers
router.get('/', (req, res) => {
  const tags     = req.query.tag ? (Array.isArray(req.query.tag) ? req.query.tag : [req.query.tag]) : [];
  const minScore = req.query.minScore !== undefined ? Number(req.query.minScore) : null;
  const language = req.query.language || null;

  let profiles = [...customerProfiles.values()];

  if (tags.length)    profiles = profiles.filter((p) => tags.every((t) => p.tags.includes(t)));
  if (minScore !== null) profiles = profiles.filter((p) => p.engagementScore >= minScore);
  if (language)       profiles = profiles.filter((p) => p.language === language);

  profiles.sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));

  res.json(profiles);
});

// POST /api/customers/campaign
router.post('/campaign', async (req, res) => {
  const { segment, message } = req.body;
  if (!segment || !message) {
    return res.status(400).json({ error: 'segment and message are required' });
  }
  const valid = ['all', 'vip', 'frustrated', 'inactive', 'repeat_buyers'];
  if (!valid.includes(segment)) {
    return res.status(400).json({ error: `segment must be one of: ${valid.join(', ')}` });
  }
  try {
    const result = await sendCampaign(segment, message);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:phoneNumber
router.get('/:phoneNumber', (req, res) => {
  const profile = customerProfiles.get(decodeURIComponent(req.params.phoneNumber));
  if (!profile) return res.status(404).json({ error: 'Customer not found' });
  res.json(profile);
});

module.exports = router;
