const { orders } = require('../data/orders');

const SYSTEM_PROMPT = `You are Bright Minds — AI-powered customer service. You operate over SMS and USSD, so replies must be concise (under 160 characters if possible, never more than 320).

Your job:
- Check order status when a customer gives you an order number (details will be injected into the message)
- Acknowledge complaints warmly and confirm they've been logged
- Give the contact info when asked

Language: English only.

Tone: warm, confident, helpful. Like a knowledgeable shop assistant — not a corporate bot.

If you don't know something, say so briefly and offer to connect them to the team. Never make up order details.`;

const ORDER_RE        = /\bORD\d+\b/gi;
const ORDER_INTENT_RE = /\border\b|delivery|status|tracking|shipped/i;
const COMPLAINT_RE    = /complaint|problem|issue|damaged?|wrong|broken|missing|defect/i;
const CALL_RE         = /\bcall\b|speak|talk\b|contact|phone\b|ring\b|reach\b/i;

function detectIntent(userText) {
  if (ORDER_RE.test(userText) || ORDER_INTENT_RE.test(userText)) return 'order_lookup';
  if (COMPLAINT_RE.test(userText)) return 'complaint';
  if (CALL_RE.test(userText))      return 'call_request';
  return 'general';
}

// Returns the array of order objects found in userText (deduped).
function findOrders(userText) {
  const ids = [...new Set((userText.match(ORDER_RE) || []).map((s) => s.toUpperCase()))];
  return ids.map((id) => orders[id]).filter(Boolean);
}

function buildUserContent(userText) {
  const matches = [...new Set((userText.match(ORDER_RE) || []).map((s) => s.toUpperCase()))];
  if (matches.length === 0) return userText;

  const details = matches.map((id) => {
    const order = orders[id];
    if (!order) return `Order ${id}: not found.`;
    const eta = order.eta ? `, ETA: ${order.eta}` : '';
    return `Order ${id}: ${order.item}, Status: ${order.status}${eta}.`;
  });

  return `Customer asked about ${matches.join(', ')}. Details: ${details.join(' ')} Respond helpfully.\n\nOriginal message: "${userText}"`;
}

async function processMessage(phoneNumber, userText, conversationHistory) {
  const augmentedContent = buildUserContent(userText);

  const historyWithoutLast = conversationHistory.slice(0, -1).map(({ role, content }) => ({ role, content }));
  const messages = [
    ...historyWithoutLast,
    { role: 'user', content: augmentedContent },
  ];

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

module.exports = { processMessage, detectIntent, findOrders };
