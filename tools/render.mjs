#!/usr/bin/env node
// Usage: node tools/render.mjs [--lang en|zh] [--sections] [--write]
// --write regenerates the marked blocks in README.md and README.zh-CN.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadData, renderTable, renderSections } from './lib.mjs';

const args = process.argv.slice(2);
const data = loadData();

function replaceBlock(file, marker, content) {
  const start = `<!-- ${marker}:start -->`, end = `<!-- ${marker}:end -->`;
  const text = readFileSync(file, 'utf8');
  const i = text.indexOf(start), j = text.indexOf(end);
  if (i < 0 || j < 0 || j < i) throw new Error(`${file}: markers ${start} ... ${end} not found`);
  writeFileSync(file, text.slice(0, i + start.length) + '\n' + content + '\n' + text.slice(j));
  console.log(`updated ${file} (${marker})`);
}

if (args.includes('--write')) {
  const root = new URL('..', import.meta.url).pathname;
  replaceBlock(`${root}README.md`, 'programs-table', renderTable(data.programs, 'en'));
  replaceBlock(`${root}README.md`, 'programs-sections', renderSections(data.programs, 'en'));
  replaceBlock(`${root}README.zh-CN.md`, 'programs-table', renderTable(data.programs, 'zh'));
  replaceBlock(`${root}README.zh-CN.md`, 'programs-sections', renderSections(data.programs, 'zh'));
} else {
  const lang = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : 'en';
  console.log(args.includes('--sections') ? renderSections(data.programs, lang) : renderTable(data.programs, lang));
}
