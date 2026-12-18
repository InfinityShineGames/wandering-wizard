import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData } from './load.mjs';
import { glyph } from '../view/icons.js';
import { createJourney } from '../view/journey.js';

test('모든 주문과 장비, 유물, 룬, 젬에 픽셀 그림이 있다', () => {
  const data = loadData();
  const look = JSON.parse(readFileSync(new URL('../view/look.json', import.meta.url)));
  const icons = new Set(['gear', 'up', 'book', 'bag', 'lock', 'check', 'coin', 'heart', 'drop', 'hourglass']);
  for (const id of Object.keys(data.board.equips)) icons.add(look.icon[id]);
  for (const id of Object.keys(data.spells.spells)) icons.add(look.spells[id].icon);
  for (const key of ['relics', 'runes', 'gems']) {
    const entries = key === 'relics' ? data.relics.relics : data.pieces[key];
    for (const id of Object.keys(entries)) icons.add(look[key][id].art);
  }
  for (const id of [...icons, ...Object.values(look.icon)]) assert.ok(glyph(id), '누락된 그림 ' + id);
});

test('화면 회전 뒤에도 마법사를 누를 수 있고 마차가 나간 뒤에만 도착한다', async t => {
  const previous = globalThis.Image;
  t.after(() => { if (previous) globalThis.Image = previous; else delete globalThis.Image; });
  const frames = [];
  globalThis.Image = class {
    width = 200; height = 200;
    async decode() { this.name = this.src.split('/').pop(); }
  };
  const ctx = new Proxy({
    drawImage(image) { if (['walk.webp', 'run.webp', 'cast.webp'].includes(image.name)) frames.push(image.name); }
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  const canvas = {
    clientWidth: 412, clientHeight: 889, getContext: () => ctx,
    getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; }
  };
  const journey = await createJourney(canvas);
  journey.reset();
  assert.equal(journey.hit(233, 445), true);
  assert.equal(journey.hit(28, 36), false);
  journey.update(.04, true);
  assert.ok(frames.includes('cast.webp'));
  canvas.clientWidth = 889; canvas.clientHeight = 412;
  journey.update(.04, false);
  assert.equal(journey.hit(480, 182), true);
  assert.equal(journey.running, false);
  journey.depart();
  assert.equal(journey.running, true);
  for (let i = 0; i < 20; i++) assert.equal(journey.update(.05, false), false);
  assert.ok(frames.includes('run.webp'));
  let done = false;
  for (let i = 0; i < 60 && !done; i++) done = journey.update(.05, false);
  assert.equal(done, true);
  journey.reset();
  assert.equal(journey.running, false);
  assert.equal(frames.at(-1), 'walk.webp');
});
