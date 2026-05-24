const express = require('express');
const cors = require('cors');
require('dotenv').config();

const ordersRouter    = require('./routes/orders');
const smsRouter       = require('./routes/sms');
const ussdRouter      = require('./routes/ussd');
const customersRouter = require('./routes/customers');
const { getSessions, handleInbound, getCallRequests } = require('./services/smsService');
const { runInactivityCheck } = require('./services/outreach');
const { getComplaints } = require('./data/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/orders', ordersRouter);
app.use('/api/customers', customersRouter);
app.get('/api/conversations', (_req, res) => res.json(getSessions()));
app.get('/api/complaints', (_req, res) => res.json(getComplaints()));
app.get('/api/call-requests', (_req, res) => res.json(getCallRequests()));
app.post('/dev/simulate-sms', async (req, res) => {
  const { phoneNumber, text } = req.body;
  if (!phoneNumber || !text) {
    return res.status(400).json({ error: 'phoneNumber and text are required' });
  }
  try {
    const reply = await handleInbound({ phoneNumber, text, shortCode: 'SIMULATE', sendReply: false });
    res.json({ reply });
  } catch (err) {
    console.error('[simulate-sms]', err);
    res.status(500).json({ error: err.message });
  }
});

app.use('/webhook/sms', smsRouter);
app.use('/webhook/ussd', ussdRouter);

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  runInactivityCheck();
  setInterval(runInactivityCheck, 6 * 60 * 60 * 1000);
  if (process.env.NODE_ENV === 'development') {
    require('./scripts/seedData').seedAll();
    console.log('[seed] Demo data loaded');
  }
});
