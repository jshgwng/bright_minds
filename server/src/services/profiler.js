const { getProfile } = require('../data/customers');

const FRUSTRATED_KW = ['angry', 'disappointed', 'useless', 'terrible', 'damaged', 'wrong', 'never again', 'annoyed', 'fed up'];
const POSITIVE_KW   = ['thank', 'great', 'good', 'happy', 'pleased', 'excellent', 'love', 'perfect', 'fast'];

function detectSentiment(text) {
  const lower = text.toLowerCase();
  const frustrated = FRUSTRATED_KW.filter((kw) => lower.includes(kw)).length;
  const positive   = POSITIVE_KW.filter((kw) => lower.includes(kw)).length;
  if (frustrated >= 2) return 'frustrated';
  if (positive >= 1 && frustrated === 0) return 'positive';
  return 'neutral';
}

function computeTags(profile, engagementScore) {
  const tags = [];
  if (profile.messageCount === 1)                           tags.push('new_customer');
  if (profile.orders.length >= 2)                           tags.push('repeat_buyer');
  if (profile.orders.length >= 3 || engagementScore >= 70) tags.push('vip');
  if (profile.sentiment === 'frustrated')                   tags.push('frustrated');
  if (profile.callRequests >= 1)                            tags.push('needs_call');
  if (profile.complaints.length >= 1)                       tags.push('complaint_filed');
  return tags;
}

function computeEngagementScore(profile, tags) {
  let score = 0;
  score += Math.min(profile.orders.length * 10, 40);
  if (profile.sentiment === 'positive')         score += 15;
  if (profile.sentiment === 'frustrated')       score -= 20;
  score += Math.min(profile.messageCount * 5, 25);
  if (tags.includes('repeat_buyer'))            score += 10;
  if (tags.includes('vip'))                     score += 10;
  return Math.max(0, Math.min(100, score));
}

// Returns { profile, prevSentiment } so caller can detect sentiment transitions.
function enrichProfile(phoneNumber, { intent, orderIds = [], complaintId, userText, language }) {
  const profile      = getProfile(phoneNumber);
  const prevSentiment = profile.sentiment;

  profile.lastSeen = new Date().toISOString();
  profile.messageCount += 1;

  if (language) profile.language = language;

  if (intent === 'order_lookup') {
    for (const id of orderIds) {
      if (!profile.orders.includes(id)) profile.orders.push(id);
    }
  }

  if (intent === 'complaint' && complaintId && !profile.complaints.includes(complaintId)) {
    profile.complaints.push(complaintId);
  }

  if (intent === 'call_request') profile.callRequests += 1;

  profile.sentiment = detectSentiment(userText);

  // Two-pass to break score ↔ vip tag circularity.
  const prelimTags       = computeTags(profile, 0);
  profile.engagementScore = computeEngagementScore(profile, prelimTags);
  profile.tags           = computeTags(profile, profile.engagementScore);

  return { profile, prevSentiment };
}

module.exports = { enrichProfile };
