import { readFileSync } from 'node:fs';

export const TYPES = ['activity', 'contest', 'revenue-share', 'bounty', 'incentive', 'grant'];
export const STATUSES = ['active', 'ended', 'unknown'];
export const FIELDS = ['id', 'name', 'nameZh', 'platform', 'type', 'status', 'prizePool', 'deadline', 'eligibility', 'howToJoin', 'entryUrl', 'sources', 'lastVerified', 'notes'];

export function loadData(path = new URL('../data/programs.json', import.meta.url)) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function isDateString(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function isUrl(s) {
  try { const u = new URL(s); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; }
}

/** Returns { errors: string[], warnings: string[] }. today: YYYY-MM-DD */
export function validateData(data, today = new Date().toISOString().slice(0, 10)) {
  const errors = [], warnings = [];
  if (!data || typeof data !== 'object') return { errors: ['root must be an object'], warnings };
  if (!Number.isInteger(data.version) || data.version < 1) errors.push('version must be a positive integer');
  if (!isDateString(data.updatedAt)) errors.push('updatedAt must be a YYYY-MM-DD date');
  if (!Array.isArray(data.programs) || data.programs.length === 0) {
    errors.push('programs must be a non-empty array');
    return { errors, warnings };
  }
  const seen = new Set();
  for (const [i, p] of data.programs.entries()) {
    const at = `programs[${i}]${p && p.id ? ` (${p.id})` : ''}`;
    if (!p || typeof p !== 'object') { errors.push(`${at}: must be an object`); continue; }
    for (const f of FIELDS) if (!(f in p)) errors.push(`${at}: missing field ${f}`);
    for (const k of Object.keys(p)) if (!FIELDS.includes(k)) errors.push(`${at}: unknown field ${k}`);
    if (typeof p.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) errors.push(`${at}: id must be kebab-case`);
    else if (seen.has(p.id)) errors.push(`${at}: duplicate id`);
    else seen.add(p.id);
    for (const f of ['name', 'nameZh', 'platform', 'eligibility', 'howToJoin']) {
      if (typeof p[f] !== 'string' || p[f].trim() === '') errors.push(`${at}: ${f} must be a non-empty string`);
    }
    if (!TYPES.includes(p.type)) errors.push(`${at}: type must be one of ${TYPES.join('/')}`);
    if (!STATUSES.includes(p.status)) errors.push(`${at}: status must be one of ${STATUSES.join('/')}`);
    if (p.prizePool !== null && typeof p.prizePool !== 'string') errors.push(`${at}: prizePool must be string or null`);
    if (p.deadline !== null && !isDateString(p.deadline)) errors.push(`${at}: deadline must be YYYY-MM-DD or null`);
    if (!isDateString(p.lastVerified)) errors.push(`${at}: lastVerified must be YYYY-MM-DD`);
    if (p.entryUrl !== null && !isUrl(p.entryUrl)) errors.push(`${at}: entryUrl must be an http(s) URL or null`);
    if (!Array.isArray(p.sources) || p.sources.length === 0) errors.push(`${at}: sources must be a non-empty array`);
    else for (const s of p.sources) if (!isUrl(s)) errors.push(`${at}: source is not a valid URL: ${s}`);
    if (typeof p.notes !== 'string') errors.push(`${at}: notes must be a string`);
    // status/deadline consistency warnings (not hard errors: rules change, humans decide)
    if (p.status === 'active' && isDateString(p.deadline) && p.deadline < today) {
      warnings.push(`${at}: status is active but deadline ${p.deadline} is before ${today} — re-verify or mark ended`);
    }
    if (p.status === 'ended' && isDateString(p.deadline) && p.deadline > today) {
      warnings.push(`${at}: status is ended but deadline ${p.deadline} is after ${today} — check dates`);
    }
    if (p.status === 'unknown') warnings.push(`${at}: status unknown — needs verification`);
  }
  return { errors, warnings };
}

/** Active first; within a status, earliest deadline first, null deadlines last. */
export function sortPrograms(programs) {
  const rank = { active: 0, unknown: 1, ended: 2 };
  return [...programs].sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return a.name.localeCompare(b.name);
  });
}

const esc = (s) => String(s ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ');

export function renderTable(programs, lang = 'en') {
  const zh = lang === 'zh';
  const head = zh
    ? '| 计划 | 平台 | 类型 | 状态 | 截止 | 奖金池/分成 | 来源 |'
    : '| Program | Platform | Type | Status | Deadline | Prize pool / share | Sources |';
  const rows = sortPrograms(programs).map((p) => {
    const name = zh ? p.nameZh : p.name;
    const link = p.entryUrl ? `[${esc(name)}](${p.entryUrl})` : esc(name);
    const sources = p.sources.map((s, i) => `[${i + 1}](${s})`).join(' ');
    return `| ${link} | ${esc(p.platform)} | ${p.type} | ${p.status} | ${p.deadline ?? '—'} | ${esc(p.prizePool)} | ${sources} |`;
  });
  return [head, '|---|---|---|---|---|---|---|', ...rows].join('\n');
}

export function renderSections(programs, lang = 'en') {
  const zh = lang === 'zh';
  return sortPrograms(programs).map((p) => {
    const title = zh ? p.nameZh : p.name;
    const lines = [
      `### ${title}`,
      '',
      zh
        ? `- 平台：${p.platform} · 类型：${p.type} · 状态：${p.status} · 截止：${p.deadline ?? '未公布/长期'} · 最后核实：${p.lastVerified}`
        : `- Platform: ${p.platform} · Type: ${p.type} · Status: ${p.status} · Deadline: ${p.deadline ?? 'none published / ongoing'} · Last verified: ${p.lastVerified}`,
      zh ? `- 奖金池/分成：${p.prizePool ?? '未公布（null）'}` : `- Prize pool / share: ${p.prizePool ?? 'not published (null)'}`,
      zh ? `- 资格门槛：${p.eligibility}` : `- Eligibility: ${p.eligibility}`,
      zh ? `- 参与方式：${p.howToJoin}` : `- How to join: ${p.howToJoin}`,
    ];
    if (p.entryUrl) lines.push(zh ? `- 官方入口：${p.entryUrl}` : `- Entry: ${p.entryUrl}`);
    lines.push(zh ? `- 来源：${p.sources.join(' · ')}` : `- Sources: ${p.sources.join(' · ')}`);
    if (p.notes) lines.push(zh ? `- 备注：${p.notes}` : `- Notes: ${p.notes}`);
    return lines.join('\n');
  }).join('\n\n');
}

/** Programs with a deadline within [today, today+days], soonest first. */
export function expiringWithin(programs, days = 30, today = new Date().toISOString().slice(0, 10)) {
  const start = new Date(`${today}T00:00:00Z`).getTime();
  const end = start + days * 86400000;
  return programs
    .filter((p) => p.deadline && p.status !== 'ended')
    .map((p) => ({ ...p, daysLeft: Math.round((new Date(`${p.deadline}T00:00:00Z`).getTime() - start) / 86400000) }))
    .filter((p) => { const t = new Date(`${p.deadline}T00:00:00Z`).getTime(); return t >= start && t <= end; })
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}
