#!/usr/bin/env node
'use strict';

const { orders } = require('../src/data/orders');

const rows = Object.values(orders).map(({ id, customer, item, status, eta }) => ({
  ID:       id,
  Customer: customer,
  Item:     item,
  Status:   status,
  ETA:      eta ?? '—',
}));

console.log('\n── Bright Minds seed orders ──────────────────────────────────\n');
console.table(rows);

const transit = rows.filter((r) => r.Status === 'In transit').length;
console.log(`  ${rows.length} orders total  |  ${transit} in transit\n`);
