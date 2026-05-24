const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../data/bright-minds.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT    NOT NULL,
    role         TEXT    NOT NULL CHECK(role IN ('user', 'assistant')),
    content      TEXT    NOT NULL,
    timestamp    TEXT    NOT NULL,
    channel      TEXT    NOT NULL DEFAULT 'sms'
  );
  CREATE INDEX IF NOT EXISTS idx_messages_phone ON messages(phone_number);
  CREATE INDEX IF NOT EXISTS idx_messages_ts    ON messages(timestamp);

  CREATE TABLE IF NOT EXISTS complaints (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT,
    text         TEXT NOT NULL,
    received_at  TEXT NOT NULL,
    channel      TEXT NOT NULL DEFAULT 'ussd'
  );
  CREATE INDEX IF NOT EXISTS idx_complaints_ts ON complaints(received_at);

  CREATE TABLE IF NOT EXISTS ussd_sessions (
    session_id   TEXT PRIMARY KEY,
    phone_number TEXT NOT NULL,
    started_at   TEXT NOT NULL,
    last_input   TEXT,
    ended        INTEGER NOT NULL DEFAULT 0
  );
`);

// ── messages ─────────────────────────────────────────────────────────────────

const stmtInsertMessage = db.prepare(`
  INSERT INTO messages (phone_number, role, content, timestamp, channel)
  VALUES (@phoneNumber, @role, @content, @timestamp, @channel)
`);

const stmtGetHistory = db.prepare(`
  SELECT role, content, timestamp
  FROM   messages
  WHERE  phone_number = ?
  ORDER  BY id ASC
`);

const stmtGetAllConversations = db.prepare(`
  SELECT phone_number, role, content, timestamp
  FROM   messages
  ORDER  BY id ASC
`);

// ── complaints ────────────────────────────────────────────────────────────────

const stmtInsertComplaint = db.prepare(`
  INSERT INTO complaints (phone_number, text, received_at, channel)
  VALUES (@phoneNumber, @text, @receivedAt, @channel)
`);

const stmtGetComplaints = db.prepare(`
  SELECT phone_number AS phoneNumber, text, received_at AS receivedAt, channel
  FROM   complaints
  ORDER  BY id ASC
`);

// ── ussd sessions ─────────────────────────────────────────────────────────────

const stmtUpsertUssdSession = db.prepare(`
  INSERT INTO ussd_sessions (session_id, phone_number, started_at, last_input, ended)
  VALUES (@sessionId, @phoneNumber, @startedAt, @lastInput, 0)
  ON CONFLICT(session_id) DO UPDATE SET last_input = excluded.last_input
`);

const stmtEndUssdSession = db.prepare(`
  UPDATE ussd_sessions SET ended = 1 WHERE session_id = ?
`);

// ── seed helpers ──────────────────────────────────────────────────────────────

function clearAll() {
  db.exec('DELETE FROM messages; DELETE FROM complaints; DELETE FROM ussd_sessions;');
}

// ── public API ────────────────────────────────────────────────────────────────

function insertMessage({ phoneNumber, role, content, timestamp, channel }) {
  stmtInsertMessage.run({ phoneNumber, role, content, timestamp, channel });
}

function getHistory(phoneNumber) {
  return stmtGetHistory.all(phoneNumber);
}

function getAllConversations() {
  const rows = stmtGetAllConversations.all();
  const map = {};
  for (const { phone_number, role, content, timestamp } of rows) {
    if (!map[phone_number]) map[phone_number] = [];
    map[phone_number].push({ role, content, timestamp });
  }
  return map;
}

function insertComplaint({ phoneNumber, text, receivedAt, channel }) {
  stmtInsertComplaint.run({ phoneNumber, text, receivedAt, channel });
}

function getComplaints() {
  return stmtGetComplaints.all();
}

function trackUssdSession({ sessionId, phoneNumber, lastInput }) {
  stmtUpsertUssdSession.run({
    sessionId,
    phoneNumber,
    startedAt: new Date().toISOString(),
    lastInput: lastInput ?? '',
  });
}

function endUssdSession(sessionId) {
  stmtEndUssdSession.run(sessionId);
}

module.exports = {
  insertMessage,
  getHistory,
  getAllConversations,
  insertComplaint,
  getComplaints,
  trackUssdSession,
  endUssdSession,
  clearAll,
};
