'use strict';

const { getProfile, customerProfiles } = require('../data/customers');
const db                               = require('../data/db');
const { agentLog }                     = require('../data/agentLog');
const { clearCallRequests, seedCallRequests } = require('../services/smsService');

// ── Timestamp helpers ─────────────────────────────────────────────────────────

function ago({ days = 0, hours = 0, minutes = 0 } = {}) {
  const ms = ((days * 24 + hours) * 60 + minutes) * 60_000;
  return new Date(Date.now() - ms).toISOString();
}

// ── Phase 1 — Clear all in-memory and DB stores ───────────────────────────────

function clearAll() {
  db.clearAll();
  customerProfiles.clear();
  agentLog.length = 0;
  clearCallRequests();
}

// ── Phase 2 — Customer profiles ───────────────────────────────────────────────

function seedProfiles() {
  // Joshua — VIP, owner
  Object.assign(getProfile('+256704073613'), {
    firstSeen:       ago({ days: 5 }),
    lastSeen:        ago({ minutes: 10 }),
    messageCount:    14,
    language:        'english',
    orders:          ['ORD011'],
    complaints:      [],
    callRequests:    0,
    sentiment:       'positive',
    tags:            ['vip', 'repeat_buyer'],
    engagementScore: 82,
    lastOutreach:    ago({ days: 1 }),
    vipNotified:     true,
    outreachHistory: [
      { type: 'vip_recognition', message: "You're a valued Bright Minds customer! Enjoy priority support.", sentAt: ago({ days: 2 }) },
      { type: 'order_followup',  message: 'Hi! How was your order ORD011? Reply GREAT, OK, or BAD.',        sentAt: ago({ days: 1 }) },
    ],
  });

  // Teammate 1 — active, neutral, complaint filed
  Object.assign(getProfile('+256787711787'), {
    firstSeen:       ago({ days: 3 }),
    lastSeen:        ago({ hours: 1 }),
    messageCount:    7,
    language:        'english',
    orders:          ['ORD012'],
    complaints:      ['COMP001'],
    callRequests:    1,
    sentiment:       'neutral',
    tags:            ['complaint_filed', 'needs_call'],
    engagementScore: 48,
    lastOutreach:    ago({ hours: 2 }),
    outreachHistory: [
      { type: 'complaint_followup', message: 'Update on COMP001: Our team has reviewed your complaint and will contact you within 2 hours.', sentAt: ago({ hours: 2 }) },
    ],
  });

  // Teammate 2 — new customer, Luganda speaker
  Object.assign(getProfile('+256762524710'), {
    firstSeen:       ago({ days: 1 }),
    lastSeen:        ago({ hours: 3 }),
    messageCount:    3,
    language:        'luganda',
    orders:          [],
    complaints:      [],
    callRequests:    1,
    sentiment:       'neutral',
    tags:            ['new_customer', 'needs_call'],
    engagementScore: 20,
    outreachHistory: [],
  });

  // Nalwoga Grace — frustrated, broken-wheel complaint
  Object.assign(getProfile('+256771234501'), {
    firstSeen:       ago({ days: 7 }),
    lastSeen:        ago({ minutes: 30 }),
    messageCount:    9,
    language:        'english',
    orders:          ['ORD001'],
    complaints:      ['COMP002'],
    callRequests:    0,
    sentiment:       'frustrated',
    tags:            ['frustrated', 'complaint_filed'],
    engagementScore: 18,
    lastOutreach:    ago({ minutes: 25 }),
    outreachHistory: [
      { type: 'frustration_alert', message: "We're sorry to hear you're having trouble. A team member will personally call you within 30 minutes.", sentAt: ago({ minutes: 25 }) },
    ],
  });

  // Mukasa Brian — repeat buyer, VIP, positive
  Object.assign(getProfile('+256782345602'), {
    firstSeen:       ago({ days: 10 }),
    lastSeen:        ago({ hours: 2 }),
    messageCount:    11,
    language:        'english',
    orders:          ['ORD002'],
    complaints:      [],
    callRequests:    0,
    sentiment:       'positive',
    tags:            ['repeat_buyer', 'vip'],
    engagementScore: 75,
    vipNotified:     true,
    outreachHistory: [],
  });

  // Akello Faith — Swahili, neutral
  Object.assign(getProfile('+256753456703'), {
    firstSeen:       ago({ days: 4 }),
    lastSeen:        ago({ hours: 5 }),
    messageCount:    4,
    language:        'swahili',
    orders:          ['ORD003'],
    complaints:      [],
    callRequests:    0,
    sentiment:       'neutral',
    tags:            ['new_customer'],
    engagementScore: 30,
    outreachHistory: [],
  });

  // Ochieng David — cancelled order, frustrated
  Object.assign(getProfile('+256704567804'), {
    firstSeen:       ago({ days: 6 }),
    lastSeen:        ago({ days: 1 }),
    messageCount:    6,
    language:        'english',
    orders:          ['ORD004'],
    complaints:      ['COMP003'],
    callRequests:    1,
    sentiment:       'frustrated',
    tags:            ['frustrated', 'complaint_filed', 'needs_call'],
    engagementScore: 12,
    outreachHistory: [],
  });

  // Remaining 6 — varied profiles
  const bulk = [
    {
      phone: '+256775678905', firstSeen: ago({ days: 4 }),  lastSeen: ago({ minutes: 20 }),
      messageCount: 5, language: 'english', orders: ['ORD005'], complaints: [],
      callRequests: 0, sentiment: 'positive', tags: ['repeat_buyer'], engagementScore: 52,
    },
    {
      phone: '+256786789006', firstSeen: ago({ days: 5 }),  lastSeen: ago({ hours: 2 }),
      messageCount: 8, language: 'luganda',  orders: ['ORD006'], complaints: [],
      callRequests: 0, sentiment: 'neutral',  tags: [],             engagementScore: 45,
    },
    {
      phone: '+256757890107', firstSeen: ago({ days: 7 }),  lastSeen: ago({ minutes: 45 }),
      messageCount: 6, language: 'english', orders: ['ORD007'], complaints: ['COMP004'],
      callRequests: 0, sentiment: 'neutral',  tags: ['complaint_filed'], engagementScore: 38,
    },
    {
      phone: '+256708901208', firstSeen: ago({ days: 3 }),  lastSeen: ago({ hours: 4 }),
      messageCount: 3, language: 'swahili', orders: ['ORD008'], complaints: [],
      callRequests: 0, sentiment: 'positive', tags: ['new_customer'], engagementScore: 35,
    },
    {
      phone: '+256779012309', firstSeen: ago({ days: 9 }),  lastSeen: ago({ days: 2 }),
      messageCount: 7, language: 'luganda',  orders: ['ORD009'], complaints: [],
      callRequests: 1, sentiment: 'neutral',  tags: ['needs_call'],  engagementScore: 47,
    },
    {
      phone: '+256780123410', firstSeen: ago({ days: 4 }),  lastSeen: ago({ hours: 3 }),
      messageCount: 4, language: 'english', orders: ['ORD010'], complaints: [],
      callRequests: 0, sentiment: 'frustrated', tags: ['frustrated'], engagementScore: 15,
    },
  ];

  for (const p of bulk) {
    const { phone, ...fields } = p;
    Object.assign(getProfile(phone), { ...fields, outreachHistory: [] });
  }
}

// ── Phase 3 — Complaints (SQLite) ─────────────────────────────────────────────

function seedComplaints() {
  const rows = [
    { phoneNumber: '+256787711787', text: 'My order ORD012 has been processing for too long, no updates',             receivedAt: ago({ hours: 2 }),    channel: 'sms' },
    { phoneNumber: '+256771234501', text: 'The office chair I received has a broken wheel, very disappointing',       receivedAt: ago({ minutes: 28 }), channel: 'sms' },
    { phoneNumber: '+256704567804', text: 'My order was cancelled without any explanation or refund information',      receivedAt: ago({ days: 1 }),     channel: 'sms' },
    { phoneNumber: '+256757890107', text: 'Delivery took way longer than promised',                                   receivedAt: ago({ days: 3 }),     channel: 'sms' },
  ];
  for (const c of rows) db.insertComplaint(c);
}

// ── Phase 4 — Conversations (SQLite messages) ─────────────────────────────────

function seedConversations() {
  const threads = [
    {
      phone: '+256704073613',
      msgs: [
        { role: 'user',      content: 'Hi, can you check my order ORD011?',                                                                                        ts: ago({ minutes: 12 }) },
        { role: 'assistant', content: 'Hi Joshua! Your order ORD011 (Gaming chair) is In transit and expected Tomorrow. Anything else I can help with?',            ts: ago({ minutes: 11 }) },
        { role: 'user',      content: 'Great, thanks!',                                                                                                             ts: ago({ minutes: 10 }) },
        { role: 'assistant', content: "You're welcome! We'll notify you when it's out for delivery.",                                                                ts: ago({ minutes: 10 }) },
      ],
    },
    {
      phone: '+256787711787',
      msgs: [
        { role: 'user',      content: "My order ORD012 has been processing for 3 days, what's happening?",                                                          ts: ago({ hours: 1, minutes: 5 }) },
        { role: 'assistant', content: "Sorry to hear that! I've logged complaint COMP001 for your order ORD012. Our team will follow up within 24hrs.",              ts: ago({ hours: 1, minutes: 4 }) },
        { role: 'user',      content: 'I need someone to call me please',                                                                                           ts: ago({ hours: 1 }) },
        { role: 'assistant', content: 'Noted! Our team will call you shortly on this number. Ref: CALL87872300. Please stay available.',                             ts: ago({ hours: 1 }) },
      ],
    },
    {
      phone: '+256771234501',
      msgs: [
        { role: 'user',      content: 'The chair I received has a broken wheel this is terrible',                                                                   ts: ago({ minutes: 33 }) },
        { role: 'assistant', content: "We're so sorry about that, Grace! Complaint COMP002 has been logged. A team member will personally call you within 30 minutes.", ts: ago({ minutes: 32 }) },
        { role: 'user',      content: 'This is unacceptable I want a replacement',                                                                                  ts: ago({ minutes: 30 }) },
        { role: 'assistant', content: "Completely understand your frustration. Your complaint is priority — our manager has been alerted and will call you.",         ts: ago({ minutes: 29 }) },
      ],
    },
    {
      phone: '+256753456703',
      msgs: [
        { role: 'user',      content: 'Habari, nataka kujua hali ya order yangu ORD003',                                                                            ts: ago({ hours: 5 }) },
        { role: 'assistant', content: 'Habari Akello! Order yako ORD003 (Laptop stand) iko katika hali ya Processing. Inatarajiwa ndani ya siku 4.',                ts: ago({ hours: 5 }) },
      ],
    },
    {
      phone: '+256762524710',
      msgs: [
        { role: 'user',      content: 'Ndi nga njagala okwogera ne someone',                                                                                        ts: ago({ hours: 3 }) },
        { role: 'assistant', content: 'Gyebale! Timu yaffe ejja kukuyita mu kiseera kya kumpi. Ref: CALL62522145. Beera wano ngat.',                                 ts: ago({ hours: 3 }) },
      ],
    },
  ];

  for (const { phone, msgs } of threads) {
    for (const m of msgs) {
      db.insertMessage({ phoneNumber: phone, role: m.role, content: m.content, timestamp: m.ts, channel: 'sms' });
    }
  }
}

// ── Phase 5 — Agent log ───────────────────────────────────────────────────────

function seedAgentLog() {
  const entries = [
    { type: 'inbound',      message: 'SMS received from +256704073613',               timestamp: ago({ minutes: 10 }), duration: null    },
    { type: 'intent',       message: 'Intent: order_lookup — ORD011',                 timestamp: ago({ minutes: 10 }), duration: null    },
    { type: 'ai_call',      message: 'DeepSeek called — model: deepseek-chat',        timestamp: ago({ minutes: 10 }), duration: '287ms' },
    { type: 'ai_reply',     message: "Reply: 'Hi Joshua! Your order ORD011...'",      timestamp: ago({ minutes: 10 }), duration: null    },
    { type: 'sms_sent',     message: 'SMS sent to +256704073613',                     timestamp: ago({ minutes: 10 }), duration: null    },
    { type: 'profile',      message: 'Profile +256704073613: score 78→82, tag: vip',  timestamp: ago({ minutes: 10 }), duration: null    },
    { type: 'inbound',      message: 'SMS received from +256771234501',               timestamp: ago({ minutes: 30 }), duration: null    },
    { type: 'intent',       message: 'Intent: complaint — keyword: broken wheel',     timestamp: ago({ minutes: 30 }), duration: null    },
    { type: 'ai_call',      message: 'DeepSeek called — model: deepseek-chat',        timestamp: ago({ minutes: 30 }), duration: '341ms' },
    { type: 'ai_reply',     message: "Reply: 'We're so sorry about that, Grace!...'", timestamp: ago({ minutes: 30 }), duration: null    },
    { type: 'sms_sent',     message: 'SMS sent to +256771234501',                     timestamp: ago({ minutes: 30 }), duration: null    },
    { type: 'notification', message: 'Owner alerted: complaint COMP002 from Grace',   timestamp: ago({ minutes: 30 }), duration: null    },
    { type: 'outreach',     message: 'Frustration alert triggered for +256771234501', timestamp: ago({ minutes: 29 }), duration: null    },
    { type: 'inbound',      message: 'SMS received from +256787711787',               timestamp: ago({ hours: 1 }),    duration: null    },
    { type: 'outreach',     message: 'complaint_followup scheduled for COMP001',      timestamp: ago({ hours: 1 }),    duration: null    },
  ];
  agentLog.push(...entries);
}

// ── Phase 6 — Call requests ───────────────────────────────────────────────────

function seedCallReqs() {
  seedCallRequests([
    { phoneNumber: '+256787711787', ref: 'CALL87872300', timestamp: ago({ hours: 1 }) },
    { phoneNumber: '+256762524710', ref: 'CALL62522145', timestamp: ago({ hours: 3 }) },
    { phoneNumber: '+256704567804', ref: 'CALL04561830', timestamp: ago({ days: 1 }) },
  ]);
}

// ── Entry point ───────────────────────────────────────────────────────────────

function seedAll() {
  clearAll();
  seedProfiles();
  seedComplaints();
  seedConversations();
  seedAgentLog();
  seedCallReqs();
}

module.exports = { seedAll };

if (process.argv[1] && process.argv[1].includes('seedData')) {
  seedAll();
  console.log('\n✓ BizAssist demo data seeded successfully');
  console.log('  12 orders · 13 customer profiles · 4 complaints · 3 call requests');
  console.log('  15 agent log entries · 5 conversation threads');
  console.log('\n  Team numbers seeded:');
  console.log('    +256704073613  Joshua        — VIP, score 82');
  console.log('    +256787711787  Teammate 1    — complaint filed, needs call');
  console.log('    +256762524710  Teammate 2    — new customer, Luganda');
  console.log('\n  Run: pnpm dev  then open http://localhost:5173');
}
