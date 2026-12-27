// 모습의 재료. 여러 조각을 한 덩이로 합쳐 그리는 부담을 줄인다
import * as THREE from 'three';
import { sculpt, clay } from '../models.js';
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (a, b, c) => {
  const s = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5;
  return s - Math.floor(s);
};
export class Kit {
  // 색 입힌 조각 모음 → 그물 하나
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = new THREE.Matrix4();
    this.root = new THREE.Matrix4();
  }
  at(x, y, z, ry = 0) {
    this.root.makeRotationY(ry);
    this.root.setPosition(x, y, z);
    return this;
  }
  add(geo, x, y, z, col, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo,
      M = new THREE.Matrix4()
        .compose(
          V3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
          V3(o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1),
        )
        .premultiply(this.root),
      N = new THREE.Matrix3().getNormalMatrix(M),
      P = g.attributes.position,
      Q = g.attributes.normal,
      v = V3(),
      c = new THREE.Color(col),
      j = o.j ?? 0.1;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      const k = 1 - j + 2 * j * hash(Math.round(v.x * 9), Math.round(v.y * 9), Math.round(v.z * 9));
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize();
      this.n.push(v.x, v.y, v.z);
      this.c.push(c.r * k, c.g * k, c.b * k);
    }
    return this;
  }
  box(w, h, d, x, y, z, col, o) {
    return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, col, o);
  }
  cyl(a, b, h, x, y, z, col, o = {}) {
    return this.add(new THREE.CylinderGeometry(a, b, h, o.n ?? 10), x, y, z, col, o);
  }
  ball(r, x, y, z, col, o) {
    return this.add(new THREE.SphereGeometry(r, 12, 9), x, y, z, col, o);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, mat ?? clay({ rim: 0.12, roughness: 0.92 }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const V = (x, y, z) => [x, y, z],
  n3 = (x, y, z) =>
    Math.sin(x * 1.7 + 1.3 * Math.sin(z * 2.1 + y)) * Math.cos(y * 2.3 + Math.sin(x * 1.9)) * Math.sin(z * 1.8 + 1.1 * Math.cos(x + y * 0.7));
// 집: 속이 빈 벽과 떼어 낼 수 있는 지붕. 안에 누가 있으면 지붕을 걷어 보여 준다
export function wallGeo(w = 2.3, d = 1.95) {
  const h = 1.62,
    P = [
      { t: 'box', a: V(0, h / 2, 0), h: [w, h / 2, d], rr: 0.1, col: '#d9c7a3' },
      { t: 'box', a: V(0, 0.17, 0), h: [w + 0.08, 0.2, d + 0.08], rr: 0.07, col: '#7f7c78', k: 0.04 },
      { t: 'box', a: V(0, 1.1, 0), h: [w - 0.2, 1.04, d - 0.2], rr: 0.05, col: '#a8906c', cut: true },
      { t: 'box', a: V(0, 0.72, d), h: [0.46, 0.66, 0.5], rr: 0.05, col: '#a8906c', cut: true },
      { t: 'box', a: V(-1.25, 1.0, d), h: [0.27, 0.24, 0.4], rr: 0.03, col: '#a8906c', cut: true },
      { t: 'box', a: V(1.35, 1.0, d), h: [0.27, 0.24, 0.4], rr: 0.03, col: '#a8906c', cut: true },
    ];
  return sculpt(P, {
    cell: 0.085,
    floor: 0,
    pad: 0.2,
    warp: (x, y, z) => 0.012 * n3(x * 5, y * 5, z * 5),
    tint: (c, x, y, z) => {
      const n = 1 + 0.16 * n3(x * 4.4, y * 7, z * 9) + 0.05 * n3(x * 11, y * 11, z * 11),
        dirt = y < 0.7 ? 0.74 + 0.37 * y : 1;
      return c.map((v) => v * n * dirt);
    },
  });
}
export function roofGeo(w = 2.3, d = 1.95) {
  const h = 1.62,
    top = 1.85,
    wd = w + 0.5,
    L = Math.hypot(top, wd),
    P = [
      { t: 'roof', a: V(0, h - 0.22, 0), top, th: 0.3, w: wd, len: d + 0.4, nx: top / L, ny: wd / L, col: '#ffffff', k: 0.05, sharp: 40 },
      { t: 'cap', a: V(0, h + 1.62, -d - 0.34), b: V(0, h + 1.62, d + 0.34), ra: 0.13, rb: 0.13, col: '#b8b0a4', k: 0.08 },
      { t: 'box', a: V(w * 0.55, h + 1.2, -d * 0.4), h: [0.25, 0.75, 0.25], rr: 0.06, col: '#b4aca6', k: 0.03, sharp: 60 },
      { t: 'box', a: V(0, h + 0.5, d - 0.12), h: [w * 0.5, 0.55, 0.1], rr: 0.04, col: '#f0e0c0', k: 0.05 },
      { t: 'box', a: V(0, h + 0.5, -d + 0.12), h: [w * 0.5, 0.55, 0.1], rr: 0.04, col: '#f0e0c0', k: 0.05 },
    ];
  return sculpt(P, {
    cell: 0.105,
    pad: 0.25,
    warp: (x, y, z) => 0.022 * Math.sin(z * 17 + Math.sin(y * 5) * 1.4) + 0.02 * Math.sin((y + Math.abs(x) * 0.2) * 14),
    tint: (c, x, y, z) => {
      const n = 1 + 0.2 * n3(x * 4.4, y * 7, z * 15) + 0.12 * Math.sin(z * 23 + y * 6);
      return c.map((v) => v * n);
    },
  });
}
export const ovenGeo = () =>
  sculpt(
    [
      { t: 'ell', a: V(0, 0.62, 0), r: [0.95, 0.85, 0.95], col: '#a89a8a' },
      { t: 'box', a: V(0, 0.22, 0), h: [1.02, 0.26, 1.0], rr: 0.1, col: '#7b7672', k: 0.08 },
      { t: 'box', a: V(0.5, 1.45, -0.5), h: [0.17, 0.5, 0.17], rr: 0.05, col: '#8a8078', k: 0.06 },
      { t: 'ell', a: V(0, 0.6, 0.85), r: [0.36, 0.33, 0.55], col: '#2a1a14', cut: true },
    ],
    {
      cell: 0.07,
      floor: 0,
      warp: (x, y, z) => 0.02 * n3(x * 6, y * 6, z * 6),
      tint: (c, x, y, z) => {
        const n = 1 + 0.2 * n3(x * 5, y * 9, z * 5);
        return c.map((v) => v * n);
      },
    },
  );
export const boulderGeo = (s) =>
  sculpt(
    [
      { t: 'ell', a: V(0, 0.3, 0), r: [0.7, 0.5, 0.55], col: '#8c8a90' },
      { t: 'ell', a: V(0.3, 0.2, 0.2), r: [0.45, 0.35, 0.4], col: '#7f7e86', k: 0.1 },
    ],
    {
      cell: 0.09,
      floor: 0,
      warp: (x, y, z) => 0.06 * n3(x * 4 + s, y * 4, z * 4 + s),
      tint: (c, x, y, z, nx, ny) => c.map((v, i) => v * (0.85 + 0.25 * Math.max(0, ny)) * (i === 1 && ny > 0.7 ? 1.12 : 1)),
    },
  );
// 사람들의 겉모습: 나이와 하는 일의 흔적과 집안의 색
const HAIR = ['#5a3520', '#2b211b', '#7a4a28', '#a8743c', '#8a3b1e', '#3d2a20'],
  GREY = '#cfcac0',
  DYE = {
    1: ['#5a4a6b', '#8b7a9a', '#d9d5cc'],
    2: ['#7a6a52', '#d8cba8', '#e8e0cc'],
    3: ['#8a4a2c', '#e4d8bd', '#c9763a'],
    4: ['#4f6b45', '#8aa05a', '#d8c25a'],
    5: ['#8a6f3a', '#cfc09a', '#b8482f'],
    6: ['#3f5f78', '#a9bccb', '#d9c9a0'],
    7: ['#4a4038', '#6b5440', '#7f8a5a'],
    8: ['#6b4a5a', '#c9b3b8', '#e8dcd8'],
  };
export function lookOf(p, i) {
  const D = DYE[p.home] ?? DYE[1],
    kid = p.age < 14,
    old = p.age > 57,
    f = p.sex === 'f',
    hair = old ? GREY : HAIR[(i * 5) % 6];
  return {
    dress: D[0],
    apron: f ? D[1] : i % 2 ? D[1] : '#6b5038',
    vest: i % 3 ? D[0] : '#5a4632',
    sleeve: ['#d9cdb2', '#cfc09a', '#c7b8a0', '#e0d6c4'][i % 4],
    scarf: f ? D[2] : hair,
    hair,
    skin: ['#e8b08a', '#dba07a', '#efbd9a', '#c98a62'][(i * 7) % 4],
    beard: !f && !kid && p.age > 24 && i % 3 !== 1 ? hair : undefined,
    old: old && !f,
    w: kid ? 0.95 : f ? 0.97 : 1.06 + (i % 4) * 0.05,
    skirt: f,
    long: i === 1,
    hat: [12, 16, 17].includes(i),
    cell: 0.034,
    tall: kid ? 0.55 + p.age * 0.022 : p.age < 18 ? 0.93 : old ? 0.95 : f ? 0.98 : 1.04,
  };
}
// 손에 든 것
export const HOLD = {
  반죽: (k) => k.ball(0.15, 0, 0.02, 0, '#efe3c6', { sy: 0.62, sz: 1.2 }),
  통나무: (k) =>
    k
      .cyl(0.13, 0.15, 1.15, 0, 0.12, 0, '#6e4f33', { rz: Math.PI / 2, n: 9 })
      .cyl(0.115, 0.135, 1.16, 0, 0.12, 0, '#c9a878', { rz: Math.PI / 2, n: 9 }),
  '구운 채소': (k) => {
    k.cyl(0.15, 0.1, 0.05, 0, 0, 0, '#7a5232');
    for (let i = 0; i < 4; i++) k.ball(0.055, Math.cos(i * 1.6) * 0.07, 0.05, Math.sin(i * 1.6) * 0.07, ['#8a7a3a', '#6b5a2c'][i % 2], { sy: 0.8 });
  },
  '볶은 밀': (k) => k.cyl(0.14, 0.09, 0.09, 0, 0, 0, '#7a5232').cyl(0.125, 0.125, 0.02, 0, 0.045, 0, '#a8742c'),
  화관: (k) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      k.ball(0.036, Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13, i % 3 === 1 ? '#5d8a3f' : ['#f1e7ff', '#ffd76a', '#ff8f7a'][i % 3]);
    }
  },
  '못 쓸 것': (k) => {
    k.cyl(0.18, 0.14, 0.13, 0, -0.04, 0, '#6b5a40');
    for (let i = 0; i < 5; i++) k.ball(0.07, Math.cos(i * 1.3) * 0.08, 0.06, Math.sin(i * 1.3) * 0.08, ['#4a4034', '#5d6a3a'][i % 2], { sy: 0.6 });
  },
  빵: (k) => k.ball(0.11, 0, 0, 0, '#c98a4a', { sy: 0.7, sz: 1.5 }).ball(0.1, 0.15, -0.01, 0.03, '#b8763a', { sy: 0.7, sz: 1.4 }),
  밀: (k) => {
    for (let i = 0; i < 9; i++)
      k.cyl(0.012, 0.012, 0.6, (i - 4) * 0.025, 0.1, (i % 3) * 0.03, '#d8b25a', { rz: (i - 4) * 0.07 }).ball(
        0.035,
        (i - 4) * 0.045,
        0.42,
        (i % 3) * 0.03,
        '#e0bd62',
        { sy: 2 },
      );
  },
  가루: (k) => k.ball(0.19, 0, 0.02, 0, '#e8e0cc', { sy: 1.15 }).cyl(0.05, 0.09, 0.1, 0, 0.23, 0, '#d8cba8'),
  채소: (k) => {
    k.cyl(0.2, 0.15, 0.14, 0, -0.04, 0, '#9a7a4a');
    for (let i = 0; i < 4; i++) k.ball(0.09, Math.cos(i * 1.6) * 0.09, 0.08, Math.sin(i * 1.6) * 0.09, ['#7fae4a', '#a8c65a'][i % 2]);
  },
  열매: (k) => {
    k.cyl(0.18, 0.14, 0.13, 0, -0.04, 0, '#9a7a4a');
    for (let i = 0; i < 6; i++) k.ball(0.055, Math.cos(i) * 0.09, 0.06, Math.sin(i) * 0.09, '#d2502f');
  },
  죽: (k) => k.cyl(0.13, 0.08, 0.1, 0, 0, 0, '#7a5232').cyl(0.115, 0.115, 0.01, 0, 0.05, 0, '#c9a860'),
  물: (k) =>
    k.cyl(0.16, 0.12, 0.24, 0, -0.06, 0, '#8a6238').cyl(0.145, 0.145, 0.01, 0, 0.055, 0, '#5a9ac0').cyl(0.166, 0.166, 0.03, 0, 0.03, 0, '#5b4a3a'),
  장작: (k) => {
    for (let i = 0; i < 6; i++)
      k.cyl(0.05, 0.05, 0.62, 0, ((i / 3) | 0) * 0.09, (i % 3) * 0.1 - 0.1, i % 2 ? '#8a6440' : '#76532f', { rz: Math.PI / 2, n: 7 });
  },
  꽃: (k) => {
    for (let i = 0; i < 5; i++)
      k.cyl(0.008, 0.008, 0.24, (i - 2) * 0.03, 0, 0, '#5d8a3f', { rz: (i - 2) * 0.12 }).ball(
        0.035,
        (i - 2) * 0.05,
        0.14,
        0,
        ['#f1e7ff', '#ffd76a', '#ff8f7a'][i % 3],
      );
  },
};

// 앉은 몸: 허리 아래를 무릎에서 꺾는다. 첫째는 걸터앉기(의자 높이 SEATH), 둘째는 바닥에 앉기. DROP 은 그때 몸이 내려가는 만큼
export const SEATH = 0.37,
  DROP = [0.17, 0.55];
const ease = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function sitMorph(mesh) {
  const G = mesh.geometry,
    P = G.attributes.position,
    N = G.attributes.normal,
    W = 0.8,
    n = 160,
    tab = [0, 1].map((kind) => {
      const T = [];
      let y = W,
        z = 0;
      const ds = W / n,
        bend = (s) => ease(0.04, 0.2, s) * (kind ? 1 : 1 - ease(0.38, 0.54, s));
      for (let i = 0; i <= n; i++) {
        const s = i * ds,
          f = (bend(s) * Math.PI) / 2;
        T.push([y, z, f]);
        z += Math.sin(f) * ds * (kind ? 0.8 : 1);
        y -= Math.cos(f) * ds;
      }
      if (!kind) {
        const k0 = Math.round(0.4 / ds),
          y0 = T[k0][0],
          y1 = T[n][0],
          g = DROP[0] + 0.015;
        for (let i = k0; i <= n; i++) T[i][0] = y0 + ((T[i][0] - y0) * (g - y0)) / (y1 - y0);
      }
      return T;
    });
  G.morphTargetsRelative = true;
  G.morphAttributes.position = [];
  G.morphAttributes.normal = [];
  for (const kind of [0, 1]) {
    const dp = new Float32Array(P.count * 3),
      dn = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      if (y >= W) continue;
      const s = W - y,
        t = Math.min(n, Math.max(0, (s / W) * n)),
        a = Math.floor(t),
        b = Math.min(n, a + 1),
        k = t - a,
        q = tab[kind],
        cy = q[a][0] + (q[b][0] - q[a][0]) * k,
        cz = q[a][1] + (q[b][1] - q[a][1]) * k,
        f = q[a][2] + (q[b][2] - q[a][2]) * k,
        w = ease(0, 0.2, s),
        th = 1 - w * (kind ? 0.68 : 0.62),
        c = Math.cos(f),
        v = Math.sin(f),
        ny = N.getY(i),
        nz = N.getZ(i);
      dp.set([x * (1 - 0.22 * w) - x, cy + z * th * v - y, cz + z * th * c - z], i * 3);
      dn.set([0, ny * c + nz * v - ny, nz * c - ny * v - nz], i * 3);
    }
    G.morphAttributes.position.push(new THREE.Float32BufferAttribute(dp, 3));
    G.morphAttributes.normal.push(new THREE.Float32BufferAttribute(dn, 3));
  }
  mesh.updateMorphTargets();
}

// 따로 짓지 않은 물건의 임시 모습(픽셀 화면이 열리지 않는 기기에서만 쓴다)
const PLAIN = {
  재: '#8a8a90',
  밀짚: '#d2ac5e',
  겨: '#d8b888',
  뒷거름: '#54402c',
  거름: '#5a4630',
  쇠: '#7c8490',
  옷감: '#e2d0b4',
  도끼: '#8c94a0',
  괭이: '#8c94a0',
  낫: '#8c94a0',
  망치: '#7c8490',
  '무딘 도끼': '#7a5a48',
  '무딘 괭이': '#7a5a48',
  '무딘 낫': '#7a5a48',
  그릇: '#8a6238',
  양동이: '#8a6238',
  옷: '#4a78b8',
  빨랫감: '#b8a890',
  '젖은 옷': '#5a88b0',
  밀랍: '#e0b450',
  초: '#f0e8d8',
  꿀: '#d8902c',
  달걀: '#f0e0c8',
  '구운 달걀': '#f0d060',
  갑옷: '#9aa2b0',
  제의: '#f0ece0',
  방패: '#3a5a98',
  칼: '#aab2c0',
  창: '#aab2c0',
  지팡이: '#d8b050',
  목검: '#8a6238',
};
for (const x in PLAIN) HOLD[x] ??= (k) => k.ball(0.09, 0, 0.07, 0, PLAIN[x], { sy: 0.8 });
