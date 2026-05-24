# Bright Minds

AI-powered customer service for African SMEs over SMS and USSD.

## Stack

- **Express** — webhook receiver for Africa's Talking SMS + USSD callbacks
- **DeepSeek** — conversational AI (OpenAI-compatible API)
- **SQLite** (`better-sqlite3`) — persistent message + complaint storage
- **React + Vite** — live dashboard at `http://localhost:5173`
- **ngrok** — public tunnel for AT webhook callbacks

## Quick start

```bash
pnpm install          # install all workspace deps
pnpm dev              # start Express (:3000) + Vite (:5173) in parallel
```

Copy `server/.env.example` → `server/.env` and fill in credentials.

## Webhook URLs (AT Sandbox Dashboard)

Replace `<ngrok-url>` with the active tunnel URL from `ngrok http 3000`:

```
SMS callback:   https://<ngrok-url>/webhook/sms
USSD callback:  https://<ngrok-url>/webhook/ussd
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/orders` | All seed orders |
| GET | `/api/conversations` | Active SMS sessions (from DB) |
| GET | `/api/complaints` | All filed complaints (from DB) |
| POST | `/dev/simulate-sms` | Simulate inbound SMS end-to-end |

## Test notifications

Start the server, then run any of these to exercise the three notification scenarios.
Each fires the DeepSeek reply **and** the appropriate AT notification SMS(es).

### Scenario 1 — Order lookup (customer + no owner alert)

```bash
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256700000001", "text": "Check order ORD001"}'
```

Expected: DeepSeek reply + `Bright Minds: Your order ORD001 for Office chair is currently In transit. ETA: 2 days. Reply with any questions.`

### Scenario 2 — Complaint (customer receipt + SME owner alert)

```bash
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256700000001", "text": "My package arrived damaged"}'
```

Expected: DeepSeek reply + `Bright Minds: Complaint COMP###### received...` to customer + alert to `SME_OWNER_PHONE`.

### Scenario 3 — Call request (callback refs to both parties)

```bash
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256700000001", "text": "I need to speak to someone"}'
```

Expected: DeepSeek reply + `Bright Minds: Our team will call you shortly... Ref: CALL####HHMM` to customer + alert to `SME_OWNER_PHONE`.

## Seed orders

```bash
cd server && npm run seed
```

| ID | Customer | Item | Status | ETA |
|----|----------|------|--------|-----|
| ORD001 | Nalwoga Grace | Office chair | In transit | 2 days |
| ORD002 | Mwangi Brian | Standing desk | Delivered | — |
| ORD003 | Atieno Sharon | Laptop stand | Processing | 5 days |
| ORD004 | Juma Hassan | Ergonomic keyboard | Cancelled | — |
| ORD005 | Achieng Mercy | Monitor riser | Ready for pickup | — |
