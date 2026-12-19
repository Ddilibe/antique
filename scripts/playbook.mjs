#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = process.cwd();
const DATA_PATH = path.join(ROOT, 'src', 'data', 'playbook.json');

const CATEGORIES = ['Self-Introduction', 'Behavioral', 'Technical', 'System Design'];
const IMPORTANCE = ['Must Know', 'High Priority', 'Good to Know'];
const ORIGINS = ['My Personal Script', 'Curated Best Answer'];

function slugify(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function clean(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim();
}

async function readStore() {
  if (!existsSync(DATA_PATH)) return [];
  const raw = await readFile(DATA_PATH, 'utf8');
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error('playbook.json must contain an array');
  return data;
}

async function writeStore(entries) {
  const body = JSON.stringify(entries, null, 2) + '\n';
  await writeFile(DATA_PATH, body, 'utf8');
}

function printHelp() {
  console.log(`playbook — manage Interview & Self-Introduction entries

Usage:
  node scripts/playbook.mjs add
  node scripts/playbook.mjs list
  node scripts/playbook.mjs edit <id>

Commands:
  add    Interactively add a new Q&A entry
  list   List existing entries
  edit   Update an entry's importance and/or personal twist
`);
}

async function ask(rl, question, { required = false, def = '' } = {}) {
  while (true) {
    const suffix = def ? ` (${def})` : '';
    const answer = clean(await rl.question(`${question}${suffix}: `));
    const value = answer || def;
    if (required && !value) {
      console.log('  This field is required.');
      continue;
    }
    return value;
  }
}

async function choose(rl, question, options, defIndex = 0) {
  console.log(`\n${question}`);
  options.forEach((opt, i) => {
    const marker = i === defIndex ? '*' : ' ';
    console.log(`  ${marker} ${i + 1}. ${opt}`);
  });
  while (true) {
    const raw = clean(await rl.question(`Choose 1-${options.length} (${defIndex + 1}): `));
    if (!raw) return options[defIndex];
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 1 && n <= options.length) return options[n - 1];
    const byName = options.find((o) => o.toLowerCase() === raw.toLowerCase());
    if (byName) return byName;
    console.log('  Please enter a valid number or option name.');
  }
}

async function askMultiline(rl, label) {
  console.log(`\n${label}`);
  console.log('  Enter text. Finish with a single "." on its own line, or type "EDITOR" to open $EDITOR.');
  const lines = [];
  while (true) {
    const line = await rl.question('  > ');
    if (line.trim() === '.') break;
    if (line.trim() === 'EDITOR') {
      return await openEditor(lines.join('\n'));
    }
    lines.push(line.replace(/\r$/, ''));
  }
  return clean(lines.join('\n'));
}

async function openEditor(seed = '') {
  const editor = process.env.VISUAL || process.env.EDITOR;
  if (!editor) {
    console.log('  No $EDITOR/$VISUAL set. Falling back to inline input.');
    return seed;
  }
  const tmp = path.join(ROOT, '.playbook-draft.tmp.md');
  await writeFile(tmp, seed || '', 'utf8');
  const result = spawnSync(editor, [tmp], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error) {
    console.log(`  Could not open editor: ${result.error.message}`);
    return seed;
  }
  const content = clean(await readFile(tmp, 'utf8'));
  try { await writeFile(tmp, '', 'utf8'); } catch { /* ignore */ }
  return content;
}

async function askKeyPoints(rl) {
  console.log('\nKey Points (memory anchors). Enter 3-4 short bullets. Empty line to finish.');
  const points = [];
  while (true) {
    const p = clean(await rl.question(`  - point ${points.length + 1}: `));
    if (!p) {
      if (points.length < 1) {
        console.log('  Add at least one key point.');
        continue;
      }
      break;
    }
    points.push(p);
    if (points.length >= 6) {
      console.log('  (max 6 points reached)');
      break;
    }
  }
  return points;
}

async function askFollowUps(rl) {
  console.log('\nLikely follow-ups (optional). Enter one per line, empty line to finish.');
  const items = [];
  while (true) {
    const v = clean(await rl.question(`  - follow-up ${items.length + 1}: `));
    if (!v) break;
    items.push(v);
  }
  return items;
}

function ensureUniqueId(entries, base) {
  let id = base || 'entry';
  let n = 2;
  const has = (v) => entries.some((e) => e.id === v);
  while (has(id)) { id = `${base}-${n++}`; }
  return id;
}

function isDuplicateQuestion(entries, question) {
  const q = clean(question).toLowerCase();
  return entries.find((e) => clean(e.question).toLowerCase() === q);
}

async function cmdAdd() {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('\nAdd a new playbook entry\n');
    const entries = await readStore();

    const question = await ask(rl, 'Question', { required: true });
    const dup = isDuplicateQuestion(entries, question);
    if (dup) {
      console.error(`\nDuplicate question detected (id: ${dup.id}). Aborting.`);
      process.exitCode = 1;
      return;
    }

    const category = await choose(rl, 'Category', CATEGORIES, 0);
    const importance = await choose(rl, 'Importance / Priority', IMPORTANCE, 1);
    const origin = await choose(rl, 'Origin / Source type', ORIGINS, 0);

    const tagsRaw = await ask(rl, 'Tags (comma-separated)', { required: false, def: '' });
    const tags = tagsRaw ? tagsRaw.split(',').map((t) => clean(t)).filter(Boolean) : [];

    const keyPoints = await askKeyPoints(rl);
    const fullResponse = await askMultiline(rl, 'Full Response (multi-line supported)');
    if (!fullResponse) {
      console.error('\nFull response is required. Aborting.');
      process.exitCode = 1;
      return;
    }

    const personalTwist = clean(await ask(rl, 'Personal Twist / Adaptation (optional)', { required: false }));
    const source = origin === 'Curated Best Answer'
      ? clean(await ask(rl, 'Source / Attribution (optional)', { required: false }))
      : '';
    const followUps = await askFollowUps(rl);

    const id = ensureUniqueId(entries, slugify(question));
    const entry = {
      id,
      question,
      category,
      importance,
      origin,
      source,
      tags,
      keyPoints,
      fullResponse,
      personalTwist,
      followUps,
    };

    entries.push(entry);
    await writeStore(entries);

    console.log(`\nSaved: ${id}`);
    console.log(`  -> ${path.relative(ROOT, DATA_PATH)}`);
  } finally {
    rl.close();
  }
}

async function cmdList() {
  const entries = await readStore();
  if (entries.length === 0) {
    console.log('No playbook entries yet.');
    return;
  }
  const rank = (v) => IMPORTANCE.indexOf(v);
  const sorted = [...entries].sort((a, b) => {
    const d = rank(a.importance) - rank(b.importance);
    return d !== 0 ? d : String(a.question).localeCompare(String(b.question));
  });
  console.log(`\nPlaybook entries (${sorted.length})\n`);
  for (const e of sorted) {
    const tags = (e.tags || []).length ? ` [${e.tags.join(', ')}]` : '';
    console.log(`- ${e.id}`);
    console.log(`  ${e.importance} | ${e.category} | ${e.origin}${tags}`);
    console.log(`  Q: ${e.question}`);
  }
}

async function cmdEdit(idArg) {
  const rl = readline.createInterface({ input, output });
  try {
    const entries = await readStore();
    let id = clean(idArg || '');
    if (!id) {
      id = clean(await ask(rl, 'Entry id to edit', { required: true }));
    }
    const entry = entries.find((e) => e.id === id);
    if (!entry) {
      console.error(`No entry found with id "${id}".`);
      process.exitCode = 1;
      return;
    }

    console.log(`\nEditing: ${entry.question}\n`);
    const importance = await choose(rl, 'Importance / Priority', IMPORTANCE, Math.max(0, IMPORTANCE.indexOf(entry.importance)));
    const personalTwist = clean(await ask(rl, 'Personal Twist / Adaptation (leave blank to keep, "-" to clear)', { required: false, def: '' }));

    entry.importance = importance;
    if (personalTwist === '-') entry.personalTwist = '';
    else if (personalTwist) entry.personalTwist = personalTwist;

    await writeStore(entries);
    console.log(`\nUpdated: ${entry.id}`);
  } finally {
    rl.close();
  }
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return;
  }
  if (command === 'add') return cmdAdd();
  if (command === 'list') return cmdList();
  if (command === 'edit') return cmdEdit(rest[0]);
  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
