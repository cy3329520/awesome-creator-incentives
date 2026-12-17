#!/usr/bin/env node
import { loadData, validateData } from './lib.mjs';

const data = loadData();
const { errors, warnings } = validateData(data);
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  console.error(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}
const byStatus = {};
for (const p of data.programs) byStatus[p.status] = (byStatus[p.status] ?? 0) + 1;
console.log(`ok: ${data.programs.length} programs (${Object.entries(byStatus).map(([k, v]) => `${k}=${v}`).join(', ')}), ${warnings.length} warning(s)`);
