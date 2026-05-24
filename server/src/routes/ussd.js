const { Router } = require('express');
const { getOrderById } = require('../data/orders');
const db = require('../data/db');
const { notifyComplaint, notifyCallRequest } = require('../services/notifications');

const router = Router();

// In-memory USSD flow state (ephemeral — AT retries handle failures)
const sessions = new Map();

const MENU_MAIN = 'CON Welcome to Bright Minds\n1. Check order status\n2. File a complaint\n3. Contact us';

function handleSession(sessionId, phoneNumber, text) {
  // AT sandbox sends only the latest input, not the full accumulated string.
  // Route on stored session state; use the last *-segment as current input.
  const parts = text.split('*').map((s) => s.trim()).filter(Boolean);
  const input = parts[parts.length - 1] ?? '';
  const session = sessions.get(sessionId);

  // ── Level 0: new session, show main menu ────────────────────────────────
  if (!session || parts.length === 0) {
    sessions.set(sessionId, { level: 0 });
    return MENU_MAIN;
  }

  // ── Level 0 → 1: user picked a menu option ──────────────────────────────
  if (session.level === 0) {
    if (input === '1') {
      sessions.set(sessionId, { level: 1, choice: '1' });
      return 'CON Enter your order number:';
    }
    if (input === '2') {
      sessions.set(sessionId, { level: 1, choice: '2' });
      return 'CON Please describe your complaint:';
    }
    if (input === '3') {
      notifyCallRequest(phoneNumber).catch(() => {});
      return 'END Call us: 0700 000 000 or SMS this number. Our team will reach out shortly.';
    }
    return 'END Invalid option. Please dial again and choose 1, 2 or 3.';
  }

  // ── Level 1: handle second input based on earlier choice ────────────────
  if (session.level === 1 && session.choice === '1') {
    const orderId = input.toUpperCase();
    const order = getOrderById(orderId);
    if (!order) {
      return `END Order "${orderId}" not found. Please check the number and try again.`;
    }
    const eta = order.eta ? `\nETA: ${order.eta}` : '';
    return `END Order ${orderId}\nItem: ${order.item}\nStatus: ${order.status}${eta}`;
  }

  if (session.level === 1 && session.choice === '2') {
    notifyComplaint(phoneNumber, input, 'ussd').catch(() => {});
    return 'END Your complaint has been received. We will follow up shortly. Thank you.';
  }

  return 'END Something went wrong. Please dial again.';
}

router.post('/', (req, res) => {
  const { sessionId, phoneNumber, text = '', serviceCode } = req.body;

  console.log(`[${new Date().toISOString()}] USSD sessionId=${sessionId} phone=${phoneNumber} code=${serviceCode} text="${text}"`);

  db.trackUssdSession({ sessionId, phoneNumber, lastInput: text });

  const response = handleSession(sessionId, phoneNumber, text);

  if (response.startsWith('END')) {
    sessions.delete(sessionId);
    db.endUssdSession(sessionId);
  }

  res.set('Content-Type', 'text/plain');
  res.send(response);
});

module.exports = router;
