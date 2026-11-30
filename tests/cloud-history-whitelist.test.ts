import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cloudPayload } from '../src/lib/cloud-history';
import { MODELS } from '../src/lib/models';

const MIGRATIONS = join(import.meta.dirname, '..', 'supabase', 'migrations');
const CLEANER_DEFINITION = 'create or replace function public.clean_chat_payload(p jsonb)';

function latestCleanerBody() {
  const files = readdirSync(MIGRATIONS).filter(name => name.endsWith('.sql')).sort().reverse();
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS, file), 'utf8').replace(/\r\n/g, '\n');
    const start = sql.lastIndexOf(CLEANER_DEFINITION);
    if (start === -1) continue;
    const bodyStart = sql.indexOf('$$', start) + 2;
    return sql.slice(bodyStart, sql.indexOf('$$', bodyStart));
  }
  throw new Error('No migration defines public.clean_chat_payload');
}

function between(text: string, from: string, to: string) {
  const start = text.indexOf(from);
  assert.notEqual(start, -1, `SQL cleaner no longer contains "${from}"`);
  const end = text.indexOf(to, start + from.length);
  assert.notEqual(end, -1, `SQL cleaner no longer contains "${to}" after "${from}"`);
  return text.slice(start + from.length, end);
}

const builtKeys = (sql: string) => new Set([...sql.matchAll(/clean := (?:clean \|\| )?jsonb_build_object\('(\w+)'/g)].map(match => match[1]));
const firstObjectKeys = (sql: string) => new Set([...sql.matchAll(/'(\w+)',(?:m|p)->>'\w+'/g)].map(match => match[1]));
const sorted = (keys: Iterable<string>) => [...keys].sort();

const body = latestCleanerBody();
const assistantSql = between(body, "if m->>'role' = 'assistant' then", '\n    else\n');
const userSql = between(body, '\n    else\n', 'messages := messages ||');
const messageBaseSql = between(body, 'for m in select value', "if m->>'role' = 'assistant' then");
const conversationSql = body.slice(body.lastIndexOf('end loop;'));

const sample = cloudPayload({
  id: 'chat', title: 'title', updatedAt: 1, model: 'bf16', useAdapter: false,
  messages: [{ id: 'u', role: 'user', content: 'question' }, { id: 'a', role: 'assistant', content: 'answer', state: 'error' }],
});
const [userMessage, assistantMessage] = sample.messages;
const baseKeys = ['content', 'id', 'role'];

test('cloud payload conversation fields match the SQL cleaner whitelist', () => {
  const listKeys = [...conversationSql.matchAll(/'(\w+)',messages\)/g)].map(match => match[1]);
  assert.deepEqual(sorted(Object.keys(sample)), sorted([...builtKeys(conversationSql), ...listKeys]));
});

test('cloud payload user message fields match the SQL cleaner whitelist', () => {
  assert.deepEqual(sorted(firstObjectKeys(messageBaseSql)), baseKeys, 'SQL keeps id, role and content on every message');
  assert.deepEqual(sorted(Object.keys(userMessage)), sorted([...baseKeys, ...builtKeys(userSql)]));
});

test('cloud payload assistant message fields match the SQL cleaner whitelist', () => {
  assert.deepEqual(sorted(Object.keys(assistantMessage)), sorted([...baseKeys, ...builtKeys(assistantSql)]));
});

test('cloud payload fixed reply notes match the SQL cleaner notes', () => {
  const sqlNotes = [...assistantSql.matchAll(/m->>'state' = '(\w+)' then clean := clean \|\| jsonb_build_object\('note','([^']*)'\)/g)]
    .map(([, state, note]) => [state, note]);
  const tsNotes = (['error', 'stopped', 'complete'] as const).map(state => [state, cloudPayload({
    id: 'chat', title: 'title', updatedAt: 1, messages: [{ id: 'a', role: 'assistant', content: 'answer', state }],
  }).messages[0].note]).filter(([, note]) => note !== undefined);
  assert.deepEqual(tsNotes, sqlNotes);
});

test('cloud payload model IDs match the SQL cleaner model IDs', () => {
  const sqlModels = [...body.matchAll(/->>'model','?'?\) not in \(([^)]*)\)/g)].map(match => sorted(match[1].split(',').map(id => id.trim().replace(/'/g, ''))));
  assert.ok(sqlModels.length > 0, 'SQL cleaner no longer lists accepted model IDs');
  for (const models of sqlModels) assert.deepEqual(models, sorted(MODELS.map(model => model.id)));
});
