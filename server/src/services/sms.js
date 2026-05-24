const AfricasTalking = require('africastalking');

let _sms = null;

function getSmsClient() {
  if (_sms) return _sms;
  const apiKey   = process.env.AT_API_KEY;
  const username = process.env.AT_USERNAME;
  if (!apiKey || !username) {
    throw new Error('AT_API_KEY and AT_USERNAME must be set to send SMS');
  }
  _sms = AfricasTalking({ apiKey, username }).SMS;
  return _sms;
}

async function sendSms(to, message) {
  const sms = getSmsClient();
  const recipients = Array.isArray(to) ? to : [to];
  return sms.send({
    to: recipients,
    message,
    from: process.env.AT_SHORTCODE || undefined,
  });
}

module.exports = { sendSms };
