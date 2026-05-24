const { Router } = require('express');
const { handleInbound } = require('../services/smsService');

const router = Router();

// Africa's Talking sends POST with form-encoded body; express.urlencoded must be mounted upstream.
// AT expects HTTP 200 regardless of outcome.
router.post('/', async (req, res) => {
  const { phoneNumber, text, shortCode } = req.body;

  res.sendStatus(200);

  handleInbound({ phoneNumber, text, shortCode }).catch((err) => {
    console.error(`[${new Date().toISOString()}] smsService error:`, err);
  });
});

module.exports = router;
