// 기대값 뽑기 — JS 엔진(engine/3-run/game.js의 입구)을 씨앗과 입력 줄로 돌려, 엔진이 뷰에 보내는 메시지 줄(full · changed · tick)과
// 저장할 판 밖 값(save)을 남긴다. Rust 3-run(crates/3-run/tests/run_cases.rs)이 같은 입력에서 같은 메시지를 내는지 본다.
//   node tools/gen-run-cases.mjs ["까닭"] [--dump <파일>]
// 뽑는 것: crates/3-run/tests/run_cases.json — 장면마다 { name, seed, meta, steps, out: [{ i, step, tick, t, h, ev? }] }
//   steps: { cmd } 메뉴 명령(hello · full이면 full 메시지) | { ctl } 조작 상태(다음 ctl까지 이어짐) | { frames: n } 현실 1/60초 n번
//   out: 메시지마다 차례 i · 낸 입력 step · 엔진 틱 · 종류 t · 정규 JSON의 FNV-1a 64 지문 h · (tick 메시지면) 사건 종류 목록 ev
// 미는 차례는 host/page.js와 같다: 프레임마다 realTime → (흐르면) control({ ...ctl, first, down, downMode, downArmed }) → 시간 배율만큼 틱
//   → flush(changed → (흐르며 두 틱이 넘었거나 · 6프레임 · 사건 · changed가 있으면) tick → save가 있으면 save와 changed). 뷰 조각(view3d 겉면)은 뺀다.
// 정규 JSON: 링크처럼 JSON으로 한 번 복사한 뒤, 키를 정렬하고 수는 f64 비트(16진)로 적는다 — Rust 시험도 같은 규칙으로 지문을 만든다.
// 기대값 파일은 시험 중에 자동으로 고치지 않는다. JS 쪽 규칙이 바뀌어 다시 뽑을 때만 이 도구를 돌리고, 까닭을 "_why"와 커밋 메시지에 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { FILES } from '../engine/2-rules/content.js';
import { runner as runWith, cmd, dbg, frames, cast, drag, walk, moveTo, clearWave, IDLE, WAIT, FROST, ZAP, EARTH, FIRE } from './runner.mjs';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const dumpAt = args.indexOf('--dump'), dump = dumpAt >= 0 ? args[dumpAt + 1] : null;
const WHY = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--dump') || '비선형 진행(PROGRESSION.md, 2026-12-19) — 의뢰 흐름(로비 · 계획 · 칸 · 원흉 · 소식 · 부수기)으로 장면을 다시 씀';
const data = Object.fromEntries(FILES.map((f) => [f, JSON.parse(readFileSync(new URL(`data/${f}.json`, root), 'utf8'))]));

const runner = (seed, meta) => runWith(data, seed, meta);

const META = { gold: 900, lv: {}, unl: { zap: true, frost: true, earth: true }, done: 0, equip: ['oakstaff', 'stormglove'],
  load: { spells: { n: 'frost', e: 'zap', s: 'earth', w: 'fire' }, ally: null, equip: { n: null, e: 'stormglove', s: null, w: 'oakstaff' } } };

/** 긴 장면: 비선형 진행(PROGRESSION.md) — 튜토리얼 · 이동 · 상점 마을 · 학교 · 원흉 치기 · 파수와 소식 · 부수기 · 실패 · 버림 · 판 밖 · 동료 */
function long(R) {
  const { G, run } = R;
  const ph = () => (G.run ? G.run.phase : 'map');
  const P = () => G.meta.prog;
  const now = () => (P().clock.day - 1) * 4 + P().clock.slot;
  /** 의뢰를 끝까지(또는 n번): 싸움이면 2초마다 나온 적을 쓰러뜨리고, 소식이면 돌아가고, 계획이면 다음 칸 */
  const drive = (n = 80) => {
    for (let k = 0; k < n && G.run && !['win', 'lose'].includes(ph()); k++) {
      if (ph() === 'fight') run(frames(120), dbg({ op: 'kill_enemies' }), frames(20));
      else if (ph() === 'choice') run(cmd({ cmd: 'choose', back: true }));
      else if (ph() === 'shop') run(cmd({ cmd: 'shop_next' }));
      else run(cmd({ cmd: 'next_slot' }));
    }
  };
  run(cmd({ cmd: 'hello' }), cmd({ cmd: 'visit' }), cmd({ cmd: 'travel', to: 'market' }), cmd({ cmd: 'accept', id: 'reed_wolves' }), cmd({ cmd: 'accept', id: 'tut_oak' }));
  // 계획: 튜토리얼은 열린 일만, 넣기 · 빼기 · 둘째 칸
  run(cmd({ cmd: 'assign', at: 0, id: 'scout' }), cmd({ cmd: 'assign', at: 0, id: 'fortify' }), cmd({ cmd: 'assign', at: 0, id: 'train_self' }),
    cmd({ cmd: 'unassign', at: 0, who: 'wiz' }), cmd({ cmd: 'assign', at: 1, id: 'train_self' }), cmd({ cmd: 'assign', at: 1, id: 'fortify' }), cmd({ cmd: 'assign', at: -1, id: 'fortify' }));
  // 판 고치기: 사기 · 놓기 · 돌리기 · 합치기 · 들기 · 팔기(판 고치기에서는 안 팔림)
  run(cmd({ cmd: 'board_open' }),
    dbg({ op: 'shop', purse: 40, offers: [{ type: 'gem', key: 'power', price: 4 }, { type: 'gem', key: 'power', price: 4 }, { type: 'rune', key: 'split', price: 8 }, { type: 'rune', key: 'echo', price: 7 }] }),
    cmd({ cmd: 'offer', i: 0 }), cmd({ cmd: 'board_place', x: 0, y: 2 }), cmd({ cmd: 'offer', i: 1 }),
    cmd({ cmd: 'offer', i: 2 }), cmd({ cmd: 'board_rotate' }), cmd({ cmd: 'board_rotate' }), cmd({ cmd: 'board_place', x: -2, y: 2 }),
    cmd({ cmd: 'offer', i: 3 }), cmd({ cmd: 'board_place', x: 1, y: 3 }), cmd({ cmd: 'board_place', x: 3, y: 3 }),
    cmd({ cmd: 'board_lift', uid: 1 }), cmd({ cmd: 'board_place', x: 0, y: 2 }), cmd({ cmd: 'board_sell', uid: 1 }), dbg({ op: 'hand_to_bag' }), cmd({ cmd: 'shop_next' }));
  // 첫 공격 칸까지 · 싸움: 조작으로(걷기 · 시전 · 끌기), 웨이브 사이 쉼
  for (let k = 0; k < 6 && ph() === 'plan'; k++) run(cmd({ cmd: 'next_slot' }));
  run(frames(70, IDLE), cmd({ cmd: 'pause', on: true }), frames(5), cmd({ cmd: 'pause', on: false }));
  run(walk(1, 0, 30), walk(0, -1, 20), moveTo(24, 21));
  run(cast(FIRE, 34, 23), cast(ZAP, 34.5, 22), cast(FROST, 22, 34), drag(19, 19, 21, 18), cast(EARTH, 20, 18.75, true));
  run(dbg({ op: 'spawn', kind: 'wolf', x: 33, z: 25.5, hp: 400, burn: 3 }), dbg({ op: 'spawn', kind: 'wolf', x: 33.9, z: 25.5, hp: 400 }), cast(ZAP, 33, 25.5), dbg({ op: 'kill_enemies' }), frames(90));
  drive(); run(cmd({ cmd: 'full' }), cmd({ cmd: 'to_map' }));
  // 상점 마을: 명성에 따라 · 학교: 배우기(칸이 흐름)
  run(cmd({ cmd: 'travel', to: 'market' }), dbg({ op: 'gold', v: 600 }), cmd({ cmd: 'buy', i: 0 }), cmd({ cmd: 'buy', i: 2 }), cmd({ cmd: 'buy', i: 2 }), cmd({ cmd: 'buy', i: 5 }),
    dbg({ op: 'rep', fame: 45 }), cmd({ cmd: 'buy', i: 5 }), cmd({ cmd: 'buy', i: 1 }), cmd({ cmd: 'full' }),
    cmd({ cmd: 'travel', to: 'school' }), cmd({ cmd: 'learn', i: 0 }), cmd({ cmd: 'learn', i: 2 }), cmd({ cmd: 'learn', i: 0 }));
  // 원흉 치기(갈대 마을): 굴을 무너뜨리면 끝
  run(cmd({ cmd: 'travel', to: 'reed' }), cmd({ cmd: 'accept', id: 'reed_wolves' }), cmd({ cmd: 'assign', at: now(), id: 'read_book' }), cmd({ cmd: 'next_slot' }),
    cmd({ cmd: 'assign', at: now(), id: 'strike_root' }), cmd({ cmd: 'next_slot' }));
  run(frames(150), cast(FIRE, 22.5, 12), cast(ZAP, 22, 10), frames(100), dbg({ op: 'kill_enemies' }), frames(10));
  drive(); run(cmd({ cmd: 'to_map' }));
  // 다시 갈대 마을(신뢰가 올라 파수): 파수로 공격 때 · 소식을 알고, 공격 칸에 탐색을 넣어 소식 고르기(맡기기 · 돌아가기)
  for (let k = 0; k < 3 && !P().req.incoming.some((x) => x.id === 'reed_wolves'); k++) run(cmd({ cmd: 'travel', to: 'oak' }), cmd({ cmd: 'travel', to: 'reed' }));
  run(cmd({ cmd: 'travel', to: 'reed' }), cmd({ cmd: 'accept', id: 'reed_wolves' }));
  if (G.run) {
    run(cmd({ cmd: 'assign', at: now(), id: 'watch' }), cmd({ cmd: 'assign', at: now(), id: 'rest' }), cmd({ cmd: 'next_slot' }));
    const at = P().req.active ? P().req.active.attacks.filter((t) => t >= now()) : [];
    if (at[0] != null) run(cmd({ cmd: 'assign', at: at[0], id: 'scout' }), cmd({ cmd: 'assign', at: at[0], id: 'train_folk' }));
    if (at[1] != null) run(cmd({ cmd: 'assign', at: at[1], id: 'scout' }));
    for (let k = 0; k < 12 && G.run && ph() !== 'choice'; k++) { if (ph() === 'fight') run(frames(60), dbg({ op: 'kill_enemies' }), frames(20)); else run(cmd({ cmd: 'next_slot' })); }
    if (ph() === 'choice') run(cmd({ cmd: 'full' }), cmd({ cmd: 'choose', back: false }));
    for (let k = 0; k < 12 && G.run && ph() !== 'choice' && !['win', 'lose'].includes(ph()); k++) { if (ph() === 'fight') run(frames(60), dbg({ op: 'kill_enemies' }), frames(20)); else run(cmd({ cmd: 'next_slot' })); }
    if (ph() === 'choice') run(cmd({ cmd: 'choose', back: true }));
    drive();
  }
  run(cmd({ cmd: 'to_map' }));
  // 부수기(악명): 습격 → 목표물을 부숨
  run(dbg({ op: 'rep', infamy: 15 }), cmd({ cmd: 'travel', to: 'fog' }), cmd({ cmd: 'accept', id: 'fog_granary' }), cmd({ cmd: 'assign', at: now(), id: 'strike_root' }),
    cmd({ cmd: 'assign', at: now(), id: 'raid' }), cmd({ cmd: 'next_slot' }), frames(20), cast(FIRE, 30, 9), frames(10),
    dbg({ op: 'break_house', n: 0, blame: true }), dbg({ op: 'break_house', n: 2, blame: true }), frames(5), cmd({ cmd: 'full' }), cmd({ cmd: 'to_map' }));
  if (P().req.active) run(cmd({ cmd: 'abandon' }));
  // 실패(마법사가 쓰러짐) · 버림
  run(cmd({ cmd: 'travel', to: 'bridge' }));
  // 기한이 만료된 날은 수락 명령으로 시간을 넘길 수 없다. 새 의뢰가 올 때까지 이동한다.
  if (!P().req.incoming.some(x => x.id === 'bridge_wolves')) run(cmd({ cmd: 'travel', to: 'oak' }), cmd({ cmd: 'travel', to: 'bridge' }));
  run(cmd({ cmd: 'accept', id: 'bridge_wolves' }));
  if (ph() !== 'plan') throw new Error('돌다리 의뢰 수락 실패');
  for (let k = 0; k < 6 && ph() === 'plan'; k++) run(cmd({ cmd: 'next_slot' }));
  if (ph() === 'fight') run(frames(70, IDLE), dbg({ op: 'spawn_near', kind: 'alpha', n: 4, hp: 2000 }));
  for (let k = 0; k < 10 && ph() === 'fight'; k++) run(frames(120));
  run(cmd({ cmd: 'full' }), cmd({ cmd: 'to_map' }), cmd({ cmd: 'travel', to: 'mushroom' }), cmd({ cmd: 'accept', id: 'mushroom_boars' }), cmd({ cmd: 'give_up' }), cmd({ cmd: 'to_map' }));
  // 판 밖: 강화 · 해금(동료만) · 장착
  run(cmd({ cmd: 'meta_upgrade', id: 'hp' }), cmd({ cmd: 'meta_upgrade', id: 'body' }), cmd({ cmd: 'meta_unlock', id: 'knight' }), cmd({ cmd: 'meta_unlock', id: 'archer' }), cmd({ cmd: 'meta_unlock', id: 'frost' }),
    cmd({ cmd: 'load_spell', side: 's' }), cmd({ cmd: 'load_spell', side: 'n' }), cmd({ cmd: 'load_ally' }), cmd({ cmd: 'load_equip', side: 'w' }), cmd({ cmd: 'load_equip', side: 'e' }),
    cmd({ cmd: 'full' }));
  // 동료(궁수)를 데리고: 궁수 · 기사 · 멧돼지 판단과 화살
  run(cmd({ cmd: 'travel', to: 'mushroom' }));
  for (let k = 0; k < 3 && !P().req.incoming.some((x) => x.place === undefined && false) && !P().req.incoming.some((x) => x.id === 'mushroom_boars'); k++) run(cmd({ cmd: 'travel', to: 'oak' }), cmd({ cmd: 'travel', to: 'mushroom' }));
  run(cmd({ cmd: 'accept', id: 'mushroom_boars' }));
  for (let k = 0; k < 6 && ph() === 'plan'; k++) run(cmd({ cmd: 'next_slot' }));
  if (ph() === 'fight') run(frames(70, IDLE), dbg({ op: 'spawn_near', kind: 'boar', n: 2 }), dbg({ op: 'spawn', kind: 'knight', x: 21, z: 22 }), frames(400));
}

/** 반응 장면: 과부하(폭발) · 초전도(취약) · 증기, 메아리 룬 화염구, 원흉 치기(굴) → 장비 */
function reactions(R) {
  const { G, run } = R;
  const K = dbg({ op: 'kill_enemies' });
  run(cmd({ cmd: 'accept', id: 'tut_oak' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), frames(70, IDLE),
    dbg({ op: 'place', type: 'gem', key: 'power', x: 0, y: 2, rot: 2 }), dbg({ op: 'place', type: 'rune', key: 'echo', x: -2, y: 2, rot: 2, lv: 2 }), cmd({ cmd: 'full' }),
    dbg({ op: 'spawn', kind: 'wolf', x: 25, z: 26, hp: 500, burn: 3 }), dbg({ op: 'spawn', kind: 'wolf', x: 25.9, z: 26, hp: 500 }), cast(ZAP, 25, 26), K, frames(60),
    dbg({ op: 'spawn', kind: 'wolf', x: 25, z: 19.5, hp: 500, slow: 4 }), cast(ZAP, 25, 19.5), frames(30), cast(FIRE, 25, 19.5), frames(30), K, frames(60),
    dbg({ op: 'spawn', kind: 'wolf', x: 19, z: 25, hp: 300, collide: true }), dbg({ op: 'spawn', kind: 'boar', x: 18.5, z: 26, hp: 300 }),
    cast(FIRE, 19, 25.2), cast(FIRE, 18.8, 25.6), cast(FIRE, 19.2, 25), frames(60), K, frames(30));
  // 화염구에 마을 사람이 다 쓰러지면 의뢰 실패 — 튜토리얼을 다시 받아 이어 간다
  if (G.run.phase === 'lose') run(cmd({ cmd: 'full' }), cmd({ cmd: 'to_map' }), cmd({ cmd: 'accept', id: 'tut_oak' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), cmd({ cmd: 'next_slot' }), frames(70, IDLE));
  run(dbg({ op: 'night_end' }), dbg({ op: 'offense' }), frames(200), cast(FIRE, 22.5, 12), K, frames(10));
  run(cmd({ cmd: 'full' }), dbg({ op: 'world', kind: 'raze' }), frames(60), cmd({ cmd: 'full' }));
  for (let k = 0; k < 20 && G.run && !['win', 'lose'].includes(G.run.phase); k++) run(G.run.phase === 'fight' ? dbg({ op: 'night_end' }) : cmd({ cmd: 'next_slot' }));
  run(cmd({ cmd: 'full' }));
}

const META2 = { gold: 0, unl: { zap: true, frost: true, earth: true }, equip: ['oakstaff'],
  load: { spells: { n: 'frost', e: 'zap', s: 'earth', w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };

// 같은 출발 저장과 입력을 두 엔진에서 재생한다. 공격 결과만 앞당긴다.
function journeyCases() {
  const base = runner(5, {gold: 900});
  base.run(cmd({cmd:'accept',id:data.requests.requests.find(q=>q.tutorial).id}));
  for(let n=0;n<20 && base.G.run.phase!=='win';n++)
    base.run(base.G.run.phase==='fight'?dbg({op:'night_end'}):cmd({cmd:'next_slot'}));
  if (!base.G.meta.prog.tut) throw Error('튜토리얼 실패');
  const meta = structuredClone(base.G.meta);
  for (const v of Object.values(meta.prog.villages)) v.trust=30;
  const cases=[];
  for (const q of data.requests.requests.filter(q=>q.loot?.length)) {
    cases.push({name:'reward_'+q.id,seed:5,meta,script({G,run}){
      run(cmd({cmd:'visit'}),dbg({op:'rep',fame:100,infamy:50}),cmd({cmd:'travel',to:q.place}),cmd({cmd:'accept',id:q.id}));
      const end=q.ends.find(e=>e.result===q.loot[0].result);
      const at=(G.meta.prog.clock.day-1)*data.progress.clock.slots.length;
      if(end.on==='survive'){
        const special=data.actions.actions.find(a=>q.opens?.includes(a.id)&&a.effect.length>1);
        if(special)run(cmd({cmd:'assign',id:special.id,at}));
        for(let n=0;n<50 && G.run.phase!=='win';n++)run(G.run.phase==='fight'?dbg({op:'night_end'}):cmd({cmd:'next_slot'}));
      }else{
        run(cmd({cmd:'assign',id:end.on==='root'?'strike_root':'raid',at}),cmd({cmd:'next_slot'}));
        if(end.on==='root') run(dbg({op:'kill_enemies'}));
        else for(const n of q.targets)run(dbg({op:'break_house',n,blame:true}));
        run(frames(5,WAIT));
      }
      if(G.run.over?.result!==end.result)throw Error(q.id);
      run(cmd({cmd:'to_map'}));
      for (const key of [...G.meta.relics])run(cmd({cmd:'toggle_relic',key}),cmd({cmd:'toggle_relic',key}));
      run(cmd({cmd:'full'}));
    }});
  }
  const seen=new Set();
  for(const to of Object.keys(meta.prog.places.open)){
    const e=base.g.full().meta.lobby.encounters[to];
    if(!e||seen.has(e.id))continue;
    seen.add(e.id);
    cases.push({name:'road_'+e.id,seed:17,meta,script({run}){
      run(cmd({cmd:'visit'}),cmd({cmd:'travel',to,stop:'invalid'}),cmd({cmd:'travel',to,stop:e.id}),cmd({cmd:'travel',to,stop:e.id}),cmd({cmd:'full'}));
    }});
  }
  if(seen.size!==data.progress.travel.events.length)throw Error('빠진 길 위 사건');
  return cases;
}


// 같은 격자와 입력으로 잘못된 목책, 직접 수행, 배치 대기와 저장 복귀, 웨이브까지 확인한다.
function fieldCases() {
  const first = data.requests.requests.find(q => q.tutorial);
  return [0, data.actions.deployTrust].map(trust => {
    const meta = structuredClone(runner(5, {}).G.meta);
    meta.prog.villages[first.place].trust = trust;
    return {name:'field_'+trust,seed:5,meta,script({G,run}){
      run(cmd({cmd:'visit'}),cmd({cmd:'accept',id:first.id}));
      for(const id of first.opens) run(cmd({cmd:'assign',id,at:0}));
      const step = k => cmd({cmd:'next_slot',prepare:true,at:0,work:[{hits:[0,2,1]},{k,vertical:false}]});
      run(step(0),step(44+88*31));
      if(!G.meta.prog.villages[first.place].built?.length)throw Error('field placement');
      for(let n=0;n<5 && G.run.phase==='plan';n++)run(cmd({cmd:'next_slot',prepare:true}));
      if(trust>=data.actions.deployTrust){
        if(G.run.phase!=='deploy')throw Error('no deployment');
        run(frames(90,IDLE),cmd({cmd:'to_map'}),cmd({cmd:'resume'}));
        const actor=G.A.list.find(a=>a.kind===G.C.TOWNSFOLK);
        run(cmd({cmd:'deploy',moves:[{id:actor.id,k:0}]}));
        if(G.run.phase!=='deploy')throw Error('bad placement accepted');
        const moves=[{id:actor.id,k:44+88*36}];
        const orders=G.A.list.filter(a=>a.kind===G.C.TOWNSFOLK).map((a,i)=>({id:a.id,order:data.actions.orders[i%data.actions.orders.length].id}));
        run(cmd({cmd:'deploy',moves,orders:[...orders,orders[0]]}));
        if(G.run.phase!=='deploy')throw Error('duplicate directive accepted');
        run(cmd({cmd:'deploy',moves,orders}),cmd({cmd:'to_map'}),cmd({cmd:'resume'}));
      }
      if(G.run.phase!=='fight')throw Error('battle did not start');
      const aim={x:23,z:19,k:46+88*38,wall:false};
      run(frames(10,{...IDLE,aim,armed:0}),frames(1,{...IDLE,aim,down:aim,armed:0,first:true,mode:'cast'}),frames(trust?720:240,WAIT));
    }};
  });
}
function restart({ run }) {
  run(cmd({cmd:'visit'}));
  run(cmd({cmd:'accept',id:data.requests.requests.find(q=>q.tutorial).id}));
  for (const action of ['to_map', 'resume', 'to_map', 'new_game']) run(cmd({cmd:action}));
  run(cmd({cmd:'new_game',confirm:true}));
  run(cmd({cmd:'resume'}));
}
import { routes } from './roam-routes.mjs';
function roamScenes() {
  const free = (name, at, play) => {
    const meta = structuredClone(runner(4,{gold:450}).G.meta);
    meta.prog.tut=1; meta.prog.at=at;
    for (const v of Object.values(meta.prog.villages)) v.trust=30;
    return {name,seed:4,meta,script({G,run}){
      const send=(op,id)=>run(cmd({cmd:'roam',op,id}));
      run(dbg({op:'rep',fame:95,infamy:50}),cmd({cmd:'visit'}));
      send('open');
      play({G,run,send});
    }};
  };
  return [
    free('roam_resume','oak',({G,run,send})=>{
      send('take','rescue');send('explore');
      for(const id of ['trail','watch','den','enter','ambush']) send('choice',id);
      run(frames(24),cmd({cmd:'to_map'}),cmd({cmd:'resume'}),cmd({cmd:'retreat'}));
      send('choice','enter');send('choice','challenge');
      run(frames(6),dbg({op:'kill_enemies'}),frames(8));
      if(!G.meta.prog.roam.facts['boss:oak'])throw Error('침투 실패');
    }),
    free('roam_defense','oak',({G,run,send})=>{
      run(cmd({cmd:'outing',id:'train_self',work:[{hits:[0,2,1]}]}),cmd({cmd:'outing',id:'fortify',work:[{k:44+88*31}]}));
      for(let t=0;t<15 && !G.meta.prog.roam.threat;t++)send('wait');
      send('defend');
      if(G.run?.phase!=='deploy')throw Error('배치 실패');
      run(cmd({cmd:'deploy',moves:[]}),frames(61),dbg({op:'kill_enemies'}),frames(6));
      if(!G.meta.prog.roam.facts['guard:oak']) throw Error('방어 실패');
      for(let t=0;t<12;t++) send('wait');
      send('delegate');
      run(cmd({cmd:'travel',to:'market'})); send('buy','moonflower');
    }),
    ...routes.map(([at,jobs,path,found=[]],i)=>free('roam_jobs_'+i,at,({G,run,send})=>{
      for(const id of jobs)send('take',id);
      for(const token of path.split(' ')){
        if(token.startsWith('travel:'))run(cmd({cmd:'travel',to:token.slice(7)}));
        else if(token==='explore')send('explore');
        else send('choice',token);
        if(G.run)run(frames(5),dbg({op:'kill_enemies'}),frames(8));
      }
      for(const id of [...jobs,...found]){
        send('turn',id);
        if(!G.meta.prog.roam.done[id])throw Error('미완료 '+id);
      }
    }))
  ];
}
// 새로운 클러스터 연결을 실제 명령으로 재현한다. 명성·신뢰는 넣지 않는다.
function storyScenes() {
  const settings = at => {
    const meta=structuredClone(runner(5,{gold:150}).G.meta);
    meta.prog.tut=1; meta.prog.at=at; meta.prog.clock={day:3,slot:0};
    return meta;
  };
  const paths=[
    ['north_forge_first','oak','travel:bridge explore askBell back travel:school explore study back travel:mushroom explore nest manifest back travel:frost explore climb king back', ['north_route','king']],
    ['north_cargo_first','oak','travel:mushroom explore nest manifest back travel:bridge explore askBell back travel:school explore study back travel:frost take:frost_king', ['north_route']],
    ['relay','bridge','explore askBell back travel:fog explore boss answer wait wait travel:frost',['beacon_lit','relay']],
    ['medicine','oak','explore wagon lift promise escort explore meadow pick pick back turn:moonflower travel:mushroom wait wait explore aid back',['medicine','medicine_arrived','aid']],
    ['watch','oak','explore trail watch back travel:reed explore warn back wait wait wait wait wait wait', ['road_warning']],
    ['granary','bridge','explore askBell back travel:fog explore shadow raid break back travel:market explore ration back travel:fog', ['granary','ration']],
    ['late','market','wait '.repeat(26).trim(),['late_cart','late_signal']],
    ['early','oak','explore wagon lift escort travel:market '+'wait '.repeat(12).trim(),['rescued','escort']],
  ];
  return paths.map(([name,at,path,expected])=>({name:'story_'+name,seed:5,meta:settings(at),script({G,run}){
    const send=(op,id)=>run(cmd({cmd:'roam',op,id}));
    run(cmd({cmd:'visit'})); send('open');
    for (const token of path.split(' ')) {
      if(G.meta.prog.roam.threat && (token.startsWith('travel:')||token==='explore'||token==='wait')) send('delegate');
      if(token.startsWith('travel:')) run(cmd({cmd:'travel',to:token.slice(7)}));
      else if(token.startsWith('take:'))send('take',token.slice(5));
      else if(token.startsWith('turn:')) { if(G.meta.prog.roam.threat)send('delegate'); send('turn',token.slice(5)); }
      else if(token==='explore'||token==='wait') send(token);
      else send('choice',token);
      if(G.run)run(frames(5),dbg({op:'kill_enemies'}),frames(8));
    }
    for(const k of expected) if(!G.meta.prog.roam.facts['story:'+k])throw Error('미발생 이야기 '+k);
    run(cmd({cmd:'full'}));
  }}));
}
function tower({ G, run }) {
  const lesson = data.spells.lesson;
  run(cmd({cmd:'new_game',confirm:true,training:true}),
    cmd({cmd:'accept',id:'tut_oak'}), cmd({cmd:'inscribe',circuit:{}}), cmd({cmd:'full'}));
  if (G.run || G.meta.lesson.stage !== 'tower') throw Error('수업 전 출발');
  run(cmd({cmd:'inscribe',circuit:{board:'.......k..g.',sources:'h',links:{h:'k',k:'*'}}}), cmd({cmd:'accept',id:'tut_oak'}));
  const gear=G.meta.load.equip, order=[lesson.spell,'fire'];
  const pulse=G.meta.weave.routes[lesson.spell], fire={sources:'hg',links:{h:'k',k:'*',g:'j',j:'*'}};
  const weave={board:'......ck.jg.',routes:{pulse,fire}};
  run(cmd({cmd:'weave',gear,order,weave:{...weave,routes:{pulse,fire:pulse}}}));
  if(G.board.order.includes('fire')) throw Error('발화하지 않는 식을 등록함');
  const staff={board:'.......kc.gd',routes:{pulse,fire:{sources:'hi',links:{h:'k',k:'*',i:'l',l:'*'}}}};
  run(cmd({cmd:'weave',gear:{...gear,w:null},order,weave:staff}));
  if(G.board.order.includes('fire')) throw Error('벗은 장비의 칸을 사용함');
  run(cmd({cmd:'weave',gear,order,weave:staff}));
  if(!G.board.order.includes('fire')) throw Error('장비 경로 누락');
  run(cmd({cmd:'weave',gear,order,weave}));
  if(!G.board.order.includes('fire')) throw Error('발화하는 식 누락');
  const armed = G.board.order.indexOf(lesson.spell);
  if (armed < 0) throw Error('수업 후 장착 누락');
  for(let n=0;n<12 && G.run.phase==='plan';n++) run(cmd({cmd:'next_slot'}));
  if(G.run.phase!=='fight') throw Error('첫 싸움 진입 실패');
  const aim = {x:G.player.x+6,z:G.player.z,k:0,wall:false};
  run(frames(1,{...IDLE,aim,down:aim,armed,first:true,mode:'cast'}),frames(60,WAIT),
      frames(1,{...IDLE,aim,down:aim,armed:1,first:true,mode:'cast'}),frames(60,WAIT));
}
const SCENES = [{name:'tower', seed:7, meta:{}, script:tower}, ...storyScenes(), ...roamScenes(), ...fieldCases(), { name: 'restart', seed: 7, meta: META2, script: restart }, ...journeyCases(), { name: 'long', seed: 11, meta: META, script: long }, { name: 'reactions', seed: 7, meta: META2, script: reactions }];
const result = { _why: `${WHY} — node ${process.versions.node}`, scenes: [] };
const dumps = [];
for (const sc of SCENES) {
  const R = runner(sc.seed, sc.meta); sc.script(R);
  result.scenes.push({ name: sc.name, seed: sc.seed, meta: sc.meta, steps: R.steps, ticks: R.G.tick, out: R.out });
  dumps.push(...R.lines.map((l) => `${sc.name} ${l}`));
  const ev = {}; for (const o of R.out) for (const t of o.ev || []) ev[t] = (ev[t] || 0) + 1;
  console.log(`${sc.name}: 입력 ${R.steps.length}, 메시지 ${R.out.length}, 틱 ${R.G.tick}`, JSON.stringify(ev));
}
const file = new URL('crates/3-run/tests/run_cases.json', root);
const body = JSON.stringify(result).replace('{"_why"', '{\n"_why"').replace(',"scenes":', ',\n"scenes":');
writeFileSync(file, body + '\n');
if (dump) writeFileSync(dump, dumps.join('\n') + '\n');
