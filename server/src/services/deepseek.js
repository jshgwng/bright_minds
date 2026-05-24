const OpenAI = require('openai');

// DeepSeek exposes an OpenAI-compatible API
const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com/v1',
});

async function chat(messages, options = {}) {
  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages,
    ...options,
  });
  return response.choices[0].message.content;
}

module.exports = { chat };
