// 시험용: data/*.json을 읽는다(엔진은 파일을 읽지 않으므로 시험 · 도구가 읽어 넘긴다).
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
export const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
export function loadData() {
  const out = {};
  for (const f of readdirSync(join(root, 'data'))) if (f.endsWith('.json')) out[f.slice(0, -5)] = JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
  return out;
}
