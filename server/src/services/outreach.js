const { sendSMS }                      = require('./atSms');
const { getProfile, customerProfiles } = require('../data/customers');

const recentCampaigns = [];

// ── Outreach gate ─────────────────────────────────────────────────────────────

function canSend(profile) {
  const now = Date.now();
  if (profile.lastOutreach) {
    if (now - new Date(profile.lastOutreach).getTime() < 2 * 60 * 60 * 1000) return false;
  }
  const dayAgo     = now - 24 * 60 * 60 * 1000;
  const recentSent = profile.outreachHistory.filter((h) => new Date(h.sentAt).getTime() > dayAgo).length;
  return recentSent < 2;
}

function logSent(profile, type, message) {
  const sentAt = new Date().toISOString();
  profile.outreachHistory.push({ type, message, sentAt });
  profile.lastOutreach = sentAt;
}

// ── Message templates ─────────────────────────────────────────────────────────

const templates = {
  order_followup: {
    english: (v) => `Hi! How was your order ${v.orderId}? We'd love your feedback. Reply GREAT, OK, or BAD. — Bright Minds`,
    luganda: (v) => `Gyebale! Order ${v.orderId} yali ya ndi? Tugamba GREAT, OK, oba BAD.`,
    swahili: (v) => `Habari! Ulifikiria nini kuhusu order ${v.orderId}? Jibu GREAT, OK, au BAD.`,
  },
  complaint_followup: {
    english: (v) => `Update on ${v.compId}: Our team has reviewed your complaint and will contact you within 2 hours. — Bright Minds`,
    luganda: (v) => `Ebikuhusu ${v.compId}: Ffe tusuubiza okukuyita mu saawa 2.`,
    swahili: (v) => `Kuhusu ${v.compId}: Timu yetu itawasiliana nawe ndani ya masaa 2.`,
  },
  inactivity_nudge: {
    english: (v) => `Hey ${v.lastFour}! We have new arrivals you might like. Text ORDER to browse or call us. — Bright Minds`,
    luganda: ()   => `Baakuwa! Teri ebintu bipya. Siga ORDER okukimanya. — Bright Minds`,
    swahili: ()   => `Habari! Tuna bidhaa mpya. Tuma ORDER kujua zaidi. — Bright Minds`,
  },
  frustration_customer: {
    english: () => `We're sorry to hear you're having trouble. A team member will personally call you within 30 minutes. — Bright Minds`,
    luganda: () => `Tuli buubu. Omuntu wa ffe akukuba essimu mu dakiika 30.`,
    swahili: () => `Tunaomba msamaha. Mwanachama wa timu atakupigia simu ndani ya dakika 30.`,
  },
  vip_recognition: {
    english: () => `You're a valued Bright Minds customer! Enjoy priority support — your messages go to the front of the queue. Thank you! 🙏`,
    luganda: () => `Webale! Oli omuwagizi wa Bright Minds! Onoonya obuyambi obw'olubereberye.`,
    swahili: () => `Asante! Wewe ni mteja muhimu wa Bright Minds! Unafurahia usaidizi wa kipaumbele.`,
  },
};

function getMessage(type, language, vars = {}) {
  const t = templates[type];
  if (!t) return '';
  return (t[language] || t.english)(vars);
}

// ── Public triggers ───────────────────────────────────────────────────────────

function scheduleOrderFollowup(phoneNumber, orderId, orderDetails) {
  if (orderDetails?.status !== 'Delivered') return;
  setTimeout(async () => {
    try {
      const profile = getProfile(phoneNumber);
      if (!canSend(profile)) return;
      const msg = getMessage('order_followup', profile.language, { orderId });
      await sendSMS(phoneNumber, msg);
      logSent(profile, 'order_followup', msg);
      console.log(`[outreach] order_followup → ${phoneNumber} order=${orderId}`);
    } catch (err) {
      console.error('[outreach] order_followup:', err.message);
    }
  }, 10 * 60 * 1000);
}

function scheduleComplaintFollowup(phoneNumber, complaintId) {
  setTimeout(async () => {
    try {
      const profile = getProfile(phoneNumber);
      if (!canSend(profile)) return;
      const msg = getMessage('complaint_followup', profile.language, { compId: complaintId });
      await sendSMS(phoneNumber, msg);
      logSent(profile, 'complaint_followup', msg);
      console.log(`[outreach] complaint_followup → ${phoneNumber} comp=${complaintId}`);
    } catch (err) {
      console.error('[outreach] complaint_followup:', err.message);
    }
  }, 60 * 60 * 1000);
}

async function triggerFrustrationAlert(phoneNumber, userText) {
  try {
    const profile = getProfile(phoneNumber);
    const msg     = getMessage('frustration_customer', profile.language);
    await sendSMS(phoneNumber, msg);
    logSent(profile, 'frustration_alert', msg);

    const owner = process.env.SME_OWNER_PHONE;
    if (owner) {
      const preview  = userText.length > 80 ? userText.slice(0, 80) + '…' : userText;
      const ownerMsg = `⚠ FRUSTRATED CUSTOMER: ${phoneNumber} | Score: ${profile.engagementScore} | Last msg: ${preview} | Tags: ${profile.tags.join(', ')}`;
      await sendSMS(owner, ownerMsg);
    }
    console.log(`[outreach] frustration_alert → ${phoneNumber}`);
  } catch (err) {
    console.error('[outreach] frustration_alert:', err.message);
  }
}

async function triggerVipRecognition(phoneNumber) {
  try {
    const profile = getProfile(phoneNumber);
    if (!canSend(profile)) return;
    const msg = getMessage('vip_recognition', profile.language);
    await sendSMS(phoneNumber, msg);
    logSent(profile, 'vip_recognition', msg);
    console.log(`[outreach] vip_recognition → ${phoneNumber}`);
  } catch (err) {
    console.error('[outreach] vip_recognition:', err.message);
  }
}

function runInactivityCheck() {
  const now      = Date.now();
  const threeDays = 3 * 24 * 60 * 60 * 1000;
  console.log(`[outreach] inactivity check — ${customerProfiles.size} profiles`);

  for (const [phoneNumber, profile] of customerProfiles.entries()) {
    if (profile.orders.length === 0)                           continue;
    if (profile.sentiment === 'frustrated')                    continue;
    if (now - new Date(profile.lastSeen).getTime() < threeDays) continue;
    if (!canSend(profile))                                     continue;

    const lastFour = phoneNumber.replace(/\D/g, '').slice(-4);
    const msg      = getMessage('inactivity_nudge', profile.language, { lastFour });

    sendSMS(phoneNumber, msg)
      .then(() => { logSent(profile, 'inactivity_nudge', msg); console.log(`[outreach] inactivity_nudge → ${phoneNumber}`); })
      .catch((err) => console.error('[outreach] inactivity_nudge:', err.message));
  }
}

async function sendCampaign(segment, message) {
  const now      = Date.now();
  const threeDays = 3 * 24 * 60 * 60 * 1000;
  const sent     = [];
  const skipped  = [];

  for (const [phoneNumber, profile] of customerProfiles.entries()) {
    let match = false;
    if      (segment === 'all')           match = true;
    else if (segment === 'vip')           match = profile.tags.includes('vip');
    else if (segment === 'frustrated')    match = profile.tags.includes('frustrated');
    else if (segment === 'inactive')      match = now - new Date(profile.lastSeen).getTime() > threeDays;
    else if (segment === 'repeat_buyers') match = profile.tags.includes('repeat_buyer');

    if (!match || !canSend(profile)) { skipped.push(phoneNumber); continue; }

    try {
      await sendSMS(phoneNumber, message);
      logSent(profile, 'campaign', message);
      sent.push(phoneNumber);
    } catch {
      skipped.push(phoneNumber);
    }
  }

  recentCampaigns.unshift({ timestamp: new Date().toISOString(), segment, message: message.slice(0, 40), count: sent.length });
  if (recentCampaigns.length > 5) recentCampaigns.pop();

  return { sent: sent.length, skipped: skipped.length, recipients: sent };
}

module.exports = {
  scheduleOrderFollowup,
  scheduleComplaintFollowup,
  triggerFrustrationAlert,
  triggerVipRecognition,
  runInactivityCheck,
  sendCampaign,
  recentCampaigns,
};
