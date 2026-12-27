// 보고 듣는 것. 안과 밖은 이름이 아니라 사이에 무엇이 막고 있나로 갈린다. 두른 억새도 돌벽도 막은 만큼 막는다
import { KIND } from './stuff.js';
import { deltas, learnOf } from './feel.js';
import { sq } from './solid.js';
import * as M from './mind.js';
const abs = Math.abs;
export const Sense = {
  // q 가 거기 있는 것을 볼 수 있나
  sees3(q, x, z, R = 81) {
    const d = sq(q.x - x) + sq(q.z - z);
    return d < R && (d < 25 || this.gloom(x, z) <= 0.6) && !this.split(q.x, q.z, x, z);
  },
  // 소리의 세기가 거리와 벽만큼 줄어 얼마나 닿나(0~1). loud 1 이 사람이 힘껏 외치는 소리
  hears(q, x, z, loud = 1) {
    const d2 = sq(q.x - x) + sq(q.z - z);
    if ((loud * 700) / (d2 + 40) < 0.35) return 0;
    for (const o of this.between(q.x, q.z, x, z)) {
      void o;
      loud *= 0.48;
    }
    return Math.max(0, Math.min(1, (loud * 700) / (d2 + 40) - 0.35));
  },
  // 소리가 퍼진다. 들은 사람은 어디서 났는지 알고 자던 사람은 깰 수 있다. rope 는 그 소리를 낸 줄, by 는 당긴 사람
  // 거기가 부르는 데인 줄 아는 사람에게는 부름으로 들린다. 무엇이 울렸는지는 묻지 않는다
  sounds(p, loud, rope, by) {
    for (const q of this.p) {
      if (!q || q.away || q.dead || q.pin) continue;
      const v = this.hears(q, p[0], p[2], q.sleep ? loud * 0.3 /* 잠결에는 멀게 들린다. 잠정 */ : loud),
        call = rope && !!q.mem.place[rope.ref]?.use.부름;
      if (v <= 0.02) continue;
      if (call) q.mem.bell = this.t;
      if (q.sleep) {
        if (M.rouses(q, v, call, call ? (n) => this.pick(n, 52, q.id) : (n) => this.dice3(q, 11) % n)) this.wake(q);
        continue;
      }
      q.mem.heard = { t: this.t, p: [Math.round(p[0] * 1000) / 1000, Math.round(p[2] * 1000) / 1000], v: Math.round(v * 1000) / 1000 };
      if (q === by || q.down) continue;
      /* 제가 하려던 부름을 남이 먼저 했다 */ if (rope && q.plan.some((s) => s.on === rope.k)) this.stop(q);
      if (q.path || q.doing || q.eating) continue;
      q.fx = p[0] - q.x;
      q.fz = p[2] - q.z;
      if (call) {
        q.plan = [];
        q.pose = null;
      }
    }
  },
  // 저절로 일어난 일을 가까이 있던 사람이 본다
  tell(e, p, R = 81) {
    e.t = this.t;
    e.i = this.base + this.log.length;
    e.at ??= e.to;
    e.d ??= deltas(this, e);
    e.seen = this.p.filter((q) => q && !q.sleep && !q.dead && !q.away && this.sees3(q, p[0], p[2], R)).map((q) => q.id);
    this.log.push(e);
    for (const q of e.seen) this.witness(this.p[q], e);
    return e;
  },
  // 혼자서는 풀지 못하는 괴로움이 있으면 누구나 소리친다. 듣는 사람은 어디선가 부른다는 것과 누구의 소리인지 안다
  cries(me) {
    const g = me.g,
      hard = me.pin ? 100 : me.stuck ? 90 : me.down ? Math.max(me.sick - 20, g.목마름 - 20, g.허기 - 25) : 0;
    if (hard < 42 || me.sleep || me.dead || me.sick > 92 || me.cry > this.t - 25) return;
    const near = this.sight(me).some((v) => !v.sleep && !v.down && !v.child && v.d < 3);
    if (near && !me.pin) return;
    me.cry = this.t;
    const e = this.emit({ w: me.id, a: '몸', s: '부름', d: [['p' + me.id, '몸', -Math.round(hard / 3)]] }),
      weak = me.pin || me.stuck ? 1 : 0.55;
    for (const q of this.p) {
      if (!q || q === me || q.away || q.dead || q.down) continue;
      const v = this.hears(q, me.x, me.z, weak);
      if (v <= 0) continue;
      if (q.sleep) {
        if (this.dice(210 + q.id) % 100 < v * 70) this.wake(q);
        else continue;
      }
      const s = (q.mem.seen[me.id] ??= { t: this.t });
      s.t = this.t;
      s.at = me.at ?? me.home;
      s.down = true;
      s.sick = true;
      s.bed = me.inbed;
      s.hurt = this.t;
      s.visited = -1e9;
      s.stuck = me.pin || me.stuck ? 1 : 0;
      if (!e.seen.includes(q.id)) M.remember(q, { ...e, heard: 1 }, this.t);
      this.jolt(q);
    }
  },
  // 새로 알게 된 것이 있으니 하던 일과 다시 견주어 본다
  jolt(q) {
    q.think = 1;
  },
  // 본 것이든 들은 것이든 남의 형편을 고쳐 적는다
  heed3(q, e, trust = 1) {
    learnOf(q, e, this.t, trust, e.at && e.at !== '길' ? e.at : undefined);
  },
};
