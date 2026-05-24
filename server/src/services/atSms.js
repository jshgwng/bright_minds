async function sendSMS(phoneNumber, message) {
  try {
    const res = await fetch('https://api.africastalking.com/version1/messaging/bulk', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        apiKey: process.env.AT_API_KEY,
      },
      body: JSON.stringify({
        username: process.env.AT_USERNAME,
        message,
        senderId: process.env.AT_SENDER_ID || undefined,
        phoneNumbers: [phoneNumber],
      }),
    });

    const data = await res.json();
    const recipient = data?.SMSMessageData?.Recipients?.[0];
    const success = recipient?.statusCode === 101 || res.ok;
    const messageId = recipient?.messageId ?? null;

    console.log(`[AT-BULK] → ${phoneNumber}: ${success ? 'OK' : 'FAIL'} messageId=${messageId ?? 'none'}`);
    return { success, messageId };
  } catch (err) {
    console.error(`[AT-BULK] → ${phoneNumber}: ERROR — ${err.message}`);
    return { success: false, messageId: null };
  }
}

module.exports = { sendSMS };
