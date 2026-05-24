## SKILL 1 — get_promotions

Create server/src/data/promotions.js:

Export an array of active promotions:
[
  {
    id: "PROMO001",
    title: "Back to school sale",
    description: "20% off all office chairs and desks this week",
    code: "SCHOOL20",
    validUntil: "2026-06-01",
    applicableTo: ["office chair", "desk", "standing desk"]
  },
  {
    id: "PROMO002", 
    title: "Free delivery Kampala",
    description: "Free delivery on orders above UGX 150,000 within Kampala",
    code: "FREEKLA",
    validUntil: "2026-05-31",
    applicableTo: ["all"]
  },
  {
    id: "PROMO003",
    title: "Loyalty reward",
    description: "VIP customers get 10% off their next order automatically",
    code: "VIP10",
    validUntil: "2026-12-31",
    applicableTo: ["all"]
  }
]

Export getActivePromotions() — returns promotions where validUntil >= today.
Export getPromotionsForItem(itemName) — filters by applicableTo match.

---

## SKILL 2 — escalate_to_human

When the agent determines it cannot help (complex issue, angry customer, 
explicit request to speak to a person), it triggers a human handover.

Create server/src/data/handovers.js:
Export a handovers array (in-memory).
Each entry: { id, phoneNumber, reason, transcript, timestamp, status: "pending"|"resolved" }

Export addHandover(phoneNumber, reason, transcript) — pushes entry, returns id.
Export getHandovers() — returns all handovers sorted newest first.
Export resolveHandover(id) — sets status to "resolved".

---

## AGENT.JS UPDATES

Add these two tool definitions to the DeepSeek API call alongside 
the existing lookup_order tool:

Tool: get_promotions
  Description: "Get current promotions and discounts. Call this when a 
  customer asks about deals, discounts, offers, or promotions."
  Parameters: { item: { type: "string", description: "optional item name to filter by" } }

Tool: escalate_to_human  
  Description: "Escalate this conversation to a human agent. Call this when:
  the customer is very frustrated, the issue is too complex, the customer 
  explicitly asks to speak to a person, or you cannot resolve the issue."
  Parameters: { 
    reason: { type: "string", description: "why escalation is needed" },
    urgency: { type: "string", enum: ["normal", "urgent"] }
  }

Tool call handlers in agent.js:

  get_promotions handler:
    Call getActivePromotions() (filter by item if provided)
    Return formatted string:
      "Active promotions:\n" + promos.map(p => 
        `${p.title}: ${p.description}. Code: ${p.code} (valid until ${p.validUntil})`
      ).join("\n")
    If no promos: "No active promotions at this time."

  escalate_to_human handler:
    Call addHandover(phoneNumber, reason, conversationHistory last 6 messages)
    Send SMS to customer (via atSms.js):
      EN: "Your request has been escalated to our team. 
          Ref: [handover id]. A human agent will contact you within 1 hour."
      LG: "Baakuwa omuntu waffe ajja kukuyita mu saawa 1. Ref: [id]."
      SW: "Omoja wa timu yetu atawasiliana nawe ndani ya saa 1. Ref: [id]."
    Send SMS to owner (SME_OWNER_PHONE):
      "ESCALATION [urgency]: [phoneNumber] needs human help. 
       Reason: [reason]. Ref: [handover id]. Check dashboard."
    Log to agentLog as type: "escalation"
    Return: "escalated" (agent uses this to craft its closing message)

---

## INTENT DETECTOR UPDATE

Add to detectIntent() in agent.js:
  "promotion"  — keywords: "deal", "discount", "offer", "promo", 
                            "promotion", "cheaper", "sale", "voucher"
  "escalation" — keywords: "human", "person", "manager", "supervisor",
                            "speak to", "talk to", "real person", "call me now"

For "promotion" intent: pre-fetch promotions and inject into user message 
context (same pattern as order lookup) so DeepSeek has the data before 
generating the reply.

For "escalation" intent: set a flag so after DeepSeek replies, the 
escalate_to_human tool is always called regardless of what DeepSeek decides.

---

## NEW API ENDPOINTS

GET /api/handovers
  Returns all handovers, sorted newest first

PATCH /api/handovers/:id/resolve  
  Sets handover status to "resolved"

GET /api/promotions
  Returns active promotions from getActivePromotions()

POST /api/promotions
  Body: { title, description, code, validUntil, applicableTo }
  Adds a new promotion to the array
  (lets the SME owner add deals from the dashboard)

---

## DASHBOARD — Skills tab additions

Add to the existing dashboard (no new tab needed — add to Agent tab):

### Handovers panel (card below agent log):
Title: "Human handovers" + badge showing pending count in bg-danger

Table (table-sm table-hover):
  Columns: Ref ID | Phone | Reason | Time | Urgency | Status | Action

  Urgency column: badge bg-danger for "urgent", bg-secondary for "normal"
  Status column: badge bg-warning text-dark for "pending", bg-success for "resolved"
  Action: button "Mark resolved" (btn btn-outline-success btn-sm) 
          → calls PATCH /api/handovers/:id/resolve, refreshes table

Poll every 5 seconds. New pending handovers flash bg-danger bg-opacity-10.

### Promotions manager (small card, right column):
Title: "Active promotions"

List of current promotions, each with:
  - Title + code badge (badge bg-info text-dark font-monospace)
  - Description (small text-muted)
  - Valid until (small)
  - Remove button (x icon, btn-outline-danger btn-sm) — future scope, just UI for now

Below list: collapsed "Add promotion" form (Bootstrap collapse, toggle button):
  Inputs: Title | Description | Code | Valid until (date) | Applies to
  Submit → POST /api/promotions → refreshes list

---

## SEED DATA UPDATES

Add to seedData.js seedAll():

Seed 2 handovers:
  {
    id: "HDO001",
    phoneNumber: "+256771234501",  (Nalwoga Grace — frustrated customer)
    reason: "Customer received damaged item, requesting replacement urgently",
    urgency: "urgent",
    timestamp: 25 minutes ago,
    status: "pending"
  },
  {
    id: "HDO002", 
    phoneNumber: "+256704567804",  (Ochieng David — cancelled order)
    reason: "Customer upset about cancellation, wants refund explanation",
    urgency: "normal",
    timestamp: 1 hour ago,
    status: "resolved"
  }

---

## TEST CURLS

# Test promotion skill
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256704073613", "text": "Do you have any discounts available?"}'

# Test escalation skill  
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256771234501", "text": "I want to speak to a manager right now"}'

# Test Luganda escalation
curl -X POST http://localhost:3000/dev/simulate-sms \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+256762524710", "text": "Njagala okwogera ne omuntu, si computer"}'

# Check handovers
curl http://localhost:3000/api/handovers

# Add a new promotion
curl -X POST http://localhost:3000/api/promotions \
  -H "Content-Type: application/json" \
  -d '{"title":"Flash sale","description":"15% off webcams today only","code":"FLASH15","validUntil":"2026-05-24","applicableTo":["webcam"]}'