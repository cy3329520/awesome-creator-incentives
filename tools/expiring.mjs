#!/usr/bin/env node
// Usage: node tools/expiring.mjs [days] [--today YYYY-MM-DD]
// Lists non-ended programs whose deadline falls within the next N days (default 30).
import { loadData, expiringWithin } from './lib.mjs';

const args = process.argv.slice(2);
const days = Number(args.find((a) => /^\d+$/.test(a)) ?? 30);
const today = args.includes('--today') ? args[args.indexOf('--today') + 1] : new Date().toISOString().slice(0, 10);
const list = expiringWithin(loadData().programs, days, today);
if (!list.length) {
  console.log(`No programs expire within ${days} days of ${today}.`);
} else {
  console.log(`Expiring within ${days} days of ${today}:`);
  for (const p of list) console.log(`- ${p.deadline} (${p.daysLeft}d left) [${p.status}] ${p.name} — ${p.platform}`);
}
