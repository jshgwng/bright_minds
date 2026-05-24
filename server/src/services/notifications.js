const { sendSMS } = require('./atSms');
const db = require('../data/db');

function compId() {
  return 'COMP' + String(Date.now()).slice(-6);
}

function callRef(phoneNumber) {
  const digits = phoneNumber.replace(/\D/g, '');
  const last4  = digits.slice(-4);
  const now    = new Date();
  const hhmm   = now.toTimeString().slice(0, 5).replace(':', '');
  return `CALL${last4}${hhmm}`;
}

// Scenario 1 — order lookup confirmation
async function notifyOrderLookup(phoneNumber, foundOrders) {
  for (const order of foundOrders) {
    const eta = order.eta ? ` ETA: ${order.eta}.` : '';
    await sendSMS(
      phoneNumber,
      `Bright Minds: Your order ${order.id} for ${order.item} is currently ${order.status}.${eta} Reply with any questions.`
    );
  }
}

// Scenario 2 — complaint logged (saves to DB + notifies customer + SME owner)
async function notifyComplaint(phoneNumber, text, channel = 'sms', externalId = null) {
  const id          = externalId || compId();
  const receivedAt  = new Date().toISOString();

  db.insertComplaint({ phoneNumber, text, receivedAt, channel });

  await sendSMS(
    phoneNumber,
    `Bright Minds: Complaint ${id} received. We'll follow up within 24hrs. Thank you for your patience.`
  );

  const owner = process.env.SME_OWNER_PHONE;
  if (owner) {
    const preview = text.length > 100 ? text.slice(0, 100) + '…' : text;
    await sendSMS(owner, `New complaint ${id} from ${phoneNumber}: ${preview}`);
  }

  return id;
}

// Scenario 3 — call / callback request (notifies customer + SME owner)
async function notifyCallRequest(phoneNumber) {
  const ref  = callRef(phoneNumber);
  const time = new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });

  await sendSMS(
    phoneNumber,
    `Bright Minds: Our team will call you shortly on this number. Ref: ${ref}. Please stay available.`
  );

  const owner = process.env.SME_OWNER_PHONE;
  if (owner) {
    await sendSMS(owner, `Call request from ${phoneNumber} at ${time}. Ref: ${ref}. Please call them back.`);
  }
}

module.exports = { notifyOrderLookup, notifyComplaint, notifyCallRequest };
