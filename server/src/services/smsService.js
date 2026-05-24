const { sendSms } = require('./sms');
const { processMessage, detectIntent, findOrders } = require('./agent');
const { notifyOrderLookup, notifyComplaint, notifyCallRequest } = require('./notifications');
const { enrichProfile } = require('./profiler');
const { scheduleOrderFollowup, scheduleComplaintFollowup, triggerFrustrationAlert, triggerVipRecognition } = require('./outreach');
const db = require('../data/db');

const HISTORY_CAP = 10;

// In-memory cache: phoneNumber → { history: [{ role, content, timestamp }] }
// Lazily populated from DB — survives server restarts.
const sessions = new Map();

// Call request log: [{ phoneNumber, ref, timestamp }]
const callRequests = [];

function getOrCreateSession(phoneNumber) {
  if (!sessions.has(phoneNumber)) {
    const persisted = db.getHistory(phoneNumber);
    sessions.set(phoneNumber, { history: persisted });
  }
  return sessions.get(phoneNumber);
}

function capHistory(session) {
  if (session.history.length > HISTORY_CAP) {
    session.history.splice(0, session.history.length - HISTORY_CAP);
  }
}

// Fire notification SMSes after the conversational reply is sent.
// Never awaited by the caller — failures are swallowed inside each helper.
function fireNotifications(intent, phoneNumber, text, foundOrders, complaintId) {
  if (intent === 'order_lookup' && foundOrders.length > 0) {
    notifyOrderLookup(phoneNumber, foundOrders).catch(() => {});
  }
  if (intent === 'complaint') {
    notifyComplaint(phoneNumber, text, 'sms', complaintId).catch(() => {});
  }
  if (intent === 'call_request') {
    const ref = 'CALL' + phoneNumber.slice(-4) + Date.now().toString().slice(-4);
    callRequests.push({ phoneNumber, ref, timestamp: new Date().toISOString() });
    notifyCallRequest(phoneNumber).catch(() => {});
  }
}

async function handleInbound({ phoneNumber, text, shortCode, sendReply = true }) {
  const channel = sendReply ? 'sms' : 'simulate';
  console.log(`[${new Date().toISOString()}] [${channel}] SMS from ${phoneNumber}: ${text}`);

  // 1. Detect intent and find any referenced orders
  const intent      = detectIntent(text);
  const foundOrders = findOrders(text);
  const complaintId = intent === 'complaint' ? 'COMP' + String(Date.now()).slice(-6) : null;
  console.log(`[intent] ${intent}${foundOrders.length ? ' orders=' + foundOrders.map((o) => o.id).join(',') : ''}`);

  // 2. Update session history
  const session = getOrCreateSession(phoneNumber);
  const userTs  = new Date().toISOString();
  session.history.push({ role: 'user', content: text, timestamp: userTs });
  db.insertMessage({ phoneNumber, role: 'user', content: text, timestamp: userTs, channel });

  // 3. Generate DeepSeek reply
  const reply = await processMessage(phoneNumber, text, session.history);

  // 4. Persist assistant reply
  const botTs = new Date().toISOString();
  session.history.push({ role: 'assistant', content: reply, timestamp: botTs });
  db.insertMessage({ phoneNumber, role: 'assistant', content: reply, timestamp: botTs, channel });
  capHistory(session);

  // 5. Send conversational reply to customer
  if (sendReply) {
    await sendSms(phoneNumber, reply);
  }

  // 6. Fire notification SMSes (fire-and-forget — never blocks the response)
  fireNotifications(intent, phoneNumber, text, foundOrders, complaintId);

  // 7. Enrich customer profile
  const { profile, prevSentiment } = enrichProfile(phoneNumber, {
    intent,
    orderIds:    foundOrders.map((o) => o.id),
    complaintId,
    userText:    text,
    language:    'english',
  });

  // 8. Fire outreach triggers (fire-and-forget)
  for (const order of foundOrders) {
    scheduleOrderFollowup(phoneNumber, order.id, order);
  }
  if (intent === 'complaint' && complaintId) {
    scheduleComplaintFollowup(phoneNumber, complaintId);
  }
  if (profile.sentiment === 'frustrated' && prevSentiment !== 'frustrated') {
    triggerFrustrationAlert(phoneNumber, text).catch(() => {});
  }
  if (profile.engagementScore >= 70 && !profile.vipNotified) {
    profile.vipNotified = true;
    triggerVipRecognition(phoneNumber).catch(() => {});
  }

  return reply;
}

function getSessions() {
  return db.getAllConversations();
}

function getCallRequests() {
  return callRequests;
}

function clearCallRequests() {
  callRequests.length = 0;
}

function seedCallRequests(entries) {
  callRequests.push(...entries);
}

module.exports = { handleInbound, getSessions, getCallRequests, clearCallRequests, seedCallRequests };
