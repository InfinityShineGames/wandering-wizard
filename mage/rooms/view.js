// 화면. 엔진이 적은 자리 · 온도 · 불 · 물을 그대로 그린다. 여기서 정하는 것은 빛깔과 몸의 생김새뿐이다
import * as T3 from 'three';
const $ = (q) => document.querySelector(q),
  el = (tag, x = {}, ...L) => {
    const e = document.createElement(tag);
    for (const k in x) k in e ? (e[k] = x[k]) : e.setAttribute(k, x[k]);
    e.append(...L);
    return e;
  },
  V = (a) => new T3.Vector3(...a),
  mix = (a, b, f) => a + (b - a) * f;

/* ---------- 그리는 것 ---------- */
const cv = $('#world'),
  gl = new T3.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }),
  sc = new T3.Scene(),
  cam = new T3.PerspectiveCamera(34, 1, 0.1, 80),
  SKY = new T3.Color('#c9dcd6'),
  sun = new T3.DirectionalLight('#ffe2b8', 2.7),
  sky = new T3.HemisphereLight('#cfe4ee', '#6d6a5c', 1.5);
gl.shadowMap.enabled = true;
gl.shadowMap.type = T3.BasicShadowMap;
sc.background = SKY;
sc.fog = new T3.Fog(SKY, 24, 46);
sun.position.set(6, 11, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 });
sun.shadow.bias = -0.0015;
sun.shadow.normalBias = 0.03;
sc.add(sun, sun.target, sky);
/* 픽셀 그림: 작게 그려 여덟 단계의 빛깔로 나누고, 앞뒤가 끊기는 데에 어두운 선을 넣은 뒤 크게 편다 */
const RT = new T3.WebGLRenderTarget(4, 4, { depthTexture: new T3.DepthTexture(4, 4), minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }),
  post = new T3.ShaderMaterial({
    uniforms: { c: { value: RT.texture }, d: { value: RT.depthTexture }, px: { value: new T3.Vector2() }, near: { value: cam.near }, far: { value: cam.far } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D c,d;uniform vec2 px;uniform float near,far;
      float z(vec2 p){float n=texture2D(d,p).x*2.-1.;return 2.*near*far/(far+near-n*(far-near));}
      void main(){vec3 a=texture2D(c,u).rgb;float m=z(u),e=0.;
      e=max(e,z(u+vec2(px.x,0.))-m);e=max(e,z(u-vec2(px.x,0.))-m);e=max(e,z(u+vec2(0.,px.y))-m);e=max(e,z(u-vec2(0.,px.y))-m);
      a=pow(a,vec3(1./2.2));float l=dot(a,vec3(.3,.59,.11)),q=floor(l*9.+.5)/9.;a*=mix(1.,q/max(l,.02),.85);
      a=mix(a*vec3(.86,.86,1.1),a*vec3(1.05,1.,.93),smoothstep(.2,.75,q));
      float k=smoothstep(.1,.35,e/(1.+m*.12))*step(m,40.);a=mix(a,a*vec3(.42,.38,.5),k*.8);
      gl_FragColor=vec4(a,1.);}`,
    depthTest: false,
  }),
  sheet = new T3.Scene(),
  flat = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
sheet.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), post));

const HUE = { wood: '#a8744a', dark: '#7d5638', stone: '#8d929b', straw: '#d3b45f', clay: '#b0603f', cloth: '#5d7f96', yam: '#8a5a46', cooked: '#c98a3f', ash: '#6f6a6a', water: '#3f8fae', dung: '#5c452f' },
  hueOf = (kind, o) => (/돌|천장|바위/.test(kind) ? HUE.stone : /짚|깔개|풀|끈/.test(kind) ? HUE.straw : /솥|요강|단지|조각/.test(kind) ? HUE.clay : /옷|천/.test(kind) ? HUE.cloth : kind === '마' ? (o.brown ? HUE.cooked : HUE.yam) : /물/.test(kind) ? HUE.water : /거름/.test(kind) ? HUE.dung : /재/.test(kind) ? HUE.ash : /기둥|말뚝|버팀/.test(kind) ? HUE.dark : HUE.wood);
const geo = {
  box: new T3.BoxGeometry(2, 2, 2),
  rod: new T3.CylinderGeometry(1, 1, 1, 10),
  ball: new T3.IcosahedronGeometry(1, 1),
  disc: new T3.CylinderGeometry(1, 1, 1, 14),
  limb: new T3.CapsuleGeometry(1, 1, 3, 8),
};
const mesh = (g, m, shade = true) => ((x) => ((x.castShadow = shade), (x.receiveShadow = true), x))(new T3.Mesh(g, m)),
  UP = new T3.Vector3(0, 1, 0),
  /* 두 점을 잇는 막대 */ span = (x, a, b, r, cap) => {
    const d = b.clone().sub(a),
      L = Math.max(d.length(), 1e-4);
    x.position.copy(a).addScaledVector(d, 0.5);
    x.quaternion.setFromUnitVectors(UP, d.normalize());
    x.scale.set(r, cap ? L / 3 + r * 0.3 : L, r);
  };
/* 조각의 모양에서 덩이를 세운다: 막대는 둥글게, 나머지는 엔진이 쓰는 상자 그대로 */
const shape = (F, mat) => {
  const g = new T3.Group();
  F.parts.forEach((p, i) => {
    if (p.rod) {
      const x = mesh(geo.rod, mat);
      span(x, V(p.rod[0]), V(p.rod[1]), p.r);
      return g.add(x);
    }
    const b = F.boxes[i];
    if (!b) return;
    const x = mesh(geo.box, mat),
      M = new T3.Matrix4().makeBasis(V(b.u), V(b.v), V(b.w));
    if (M.determinant() < 0) M.makeBasis(V(b.u).negate(), V(b.v), V(b.w));
    x.quaternion.setFromRotationMatrix(M);
    x.position.set(...b.c);
    x.scale.set(...b.h.map((v) => Math.max(v, 0.004)));
    g.add(x);
  });
  return g;
};
/* 사람. 키와 무게에서 굵기를 얻고, 자세는 엔진의 것을 따른다 */
const SKIN = '#d9a27c',
  SHIRT = ['#b8503f', '#3f7f78', '#c79a3b', '#66588f'];
const person = (o, n) => {
  const g = new T3.Group(),
    inner = new T3.Group(),
    h = o.tall / 1.7,
    f = Math.sqrt(o.kg / (63 * h)) / h,
    M = (c) => new T3.MeshLambertMaterial({ color: c }),
    skin = M(SKIN),
    top = M(SHIRT[n % 4]),
    low = M('#4b4256'),
    hair = M('#3a2a25'),
    P = {};
  for (const [k, r, m] of [['chest', 0.145, top], ['hip', 0.125, low], ['armL', 0.05, skin], ['armR', 0.05, skin], ['foreL', 0.043, skin], ['foreR', 0.043, skin], ['legL', 0.075, low], ['legR', 0.075, low], ['shinL', 0.055, low], ['shinR', 0.055, low], ['neck', 0.055, skin], ['yoke', 0.075, top], ['slvL', 0.066, top], ['slvR', 0.066, top]]) {
    P[k] = mesh(geo.limb, m);
    P[k].userData.r = r * f;
    inner.add(P[k]);
  }
  P.head = new T3.Group();
  const face = mesh(geo.ball, skin),
    cap = mesh(geo.ball, hair),
    eye = [-1, 1].map((s) => ((e) => (e.position.set(s * 0.04, 0.0, 0.1), e.scale.set(0.012, 0.02, 0.012), e))(mesh(geo.ball, M('#231a1c'), false))),
    nose = mesh(geo.ball, skin, false);
  face.scale.set(0.095, 0.12, 0.105);
  cap.scale.set(0.108, 0.115, 0.108);
  cap.position.set(0, 0.035, -0.028);
  nose.scale.set(0.014, 0.022, 0.02);
  nose.position.set(0, -0.02, 0.108);
  P.head.add(face, cap, ...eye, nose);
  inner.add(P.head);
  inner.scale.setScalar(h);
  g.add(inner);
  return { g, inner, P, h, skin, top, step: 0, bend: o.pose };
};
const J = (x, y, z) => new T3.Vector3(x, y, z);
const poseTo = (B, o, speed, dt, hands) => {
  const { P } = B,
    lie = o.pose === 'lie' || !o.alive,
    sit = o.pose === 'sit',
    crawl = o.pose === 'crawl';
  B.step += dt * Math.min(9, speed * 4.2);
  const sw = speed > 0.05 && !lie ? Math.min(0.32, 0.1 + speed * 0.12) : 0,
    a = Math.sin(B.step) * sw,
    lift = Math.max(0, Math.cos(B.step)) * sw * 0.45,
    liftR = Math.max(0, -Math.cos(B.step)) * sw * 0.45,
    hipY = sit ? 0.2 : crawl ? 0.5 : 0.9,
    lean = sit ? -0.04 : crawl ? 0.5 : speed > 1.5 ? 0.12 : 0,
    chestY = crawl ? 0.56 : hipY + 0.47,
    neck = J(0, chestY + (crawl ? 0.05 : 0.06), lean),
    H = [J(-0.09, hipY, 0), J(0.09, hipY, 0)],
    S = [J(-0.19, chestY - 0.02, lean), J(0.19, chestY - 0.02, lean)],
    feet = sit ? [J(-0.12, 0.05, 0.62), J(0.12, 0.05, 0.62)] : crawl ? [J(-0.1, 0.06, -0.42), J(0.1, 0.06, -0.42)] : [J(-0.1, 0.05 + lift, a), J(0.1, 0.05 + liftR, -a)],
    knee = feet.map((q, i) => (sit ? J(q.x, 0.42, 0.36) : crawl ? J(q.x, 0.08, 0) : J(q.x, 0.48, (q.z + H[i].z) / 2 + 0.05 + (i ? liftR : lift)))),
    /* 쥔 것이 있으면 손을 그리로 */ hand = S.map((q, i) => (hands[i] ?? hands[0] ? (hands[i] ?? hands[0]).clone() : sit ? J(q.x * 1.05, 0.44, 0.3) : crawl ? J(q.x, 0.05, 0.52) : J(q.x * 1.25, 0.84, (i ? 1 : -1) * a * 0.9 + 0.03)));
  hand.forEach((q, i) => {
    const d = q.clone().sub(S[i]);
    if (d.length() > 0.58) q.copy(S[i]).add(d.setLength(0.58));
  });
  const put = (k, x, y) => span(P[k], x, y, P[k].userData.r, 1);
  put('chest', J(0, hipY + 0.12, lean * 0.3), J(0, chestY - 0.06, lean));
  put('hip', J(-0.045, hipY, 0), J(0.045, hipY, 0));
  put('neck', J(0, chestY - 0.02, lean), J(0, neck.y + 0.12, lean + (crawl ? 0.08 : 0.01)));
  put('yoke', J(-0.15, chestY - 0.01, lean), J(0.15, chestY - 0.01, lean));
  P.head.position.set(0, neck.y + 0.135, lean + (crawl ? 0.12 : 0.02));
  H.forEach((q, i) => {
    const s = i ? 'R' : 'L',
      el = S[i].clone().lerp(hand[i], 0.5).add(J((i ? 1 : -1) * 0.05, -0.04, -0.05));
    put('leg' + s, q, knee[i]);
    put('shin' + s, knee[i], feet[i]);
    put('arm' + s, S[i], el);
    put('slv' + s, S[i], S[i].clone().lerp(el, 0.45));
    put('fore' + s, el, hand[i]);
  });
  /* 누운 몸은 머리가 +z 로, 얼굴이 위로 */ const e = 1 - Math.exp(-dt * 7);
  B.lie = mix(B.lie ?? (lie ? 1 : 0), lie ? 1 : 0, e);
  B.inner.rotation.set((-Math.PI / 2) * B.lie, Math.PI * (B.lie > 0.02 ? 1 : 0) * 0, 0);
  /* 누운 몸의 두께는 엔진이 셈하는 0.28m 그대로 그린다 */ B.inner.scale.z = mix(B.h, 0.28 / 0.3, B.lie);
  B.inner.position.set(0, 0.14 * B.lie, 0.85 * B.h * B.lie);
  B.skin.color.set(o.alive ? SKIN : '#a9a5a0');
};

/* ---------- 땅과 물 ---------- */
let land = new T3.Group();
sc.add(land);
const lay = (N, C, low) => {
  land.clear();
  const half = (N * C) / 2,
    y = (i, j) => low[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))],
    P = [],
    Q = [],
    c = new T3.Color();
  /* 칸마다 제 높이의 판. 옆 칸이 낮으면 벽을 세우고, 조금만 다르면 이어 붙인다 */ const quad = (a, b, d, e, col) => {
    for (const v of [a, b, d, a, d, e]) P.push(...v), Q.push(col.r, col.g, col.b);
  };
  const hue = (i, j, k) => k ? c.set('#7a5c43').clone() : c.set( low[j * N + i] < -0.12 ? '#8a7459' : '#87a060').offsetHSL(0, 0, ((((i * 7919) ^ (j * 104729)) % 17) / 17 - 0.5) * 0.012).clone();
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = y(i, j),
        x0 = i * C - half,
        z0 = j * C - half,
        /* 기울기가 고른 비탈은 모서리를 이웃과 고르게 잇는다 */ at = (di, dj) => {
          const L = [y(i, j), y(i + di, j), y(i, j + dj), y(i + di, j + dj)];
          return Math.max(...L) - Math.min(...L) > 0.55 ? h : (L[0] + L[1] + L[2] + L[3]) / 4;
        },
        a = [x0, at(-1, -1), z0],
        b = [x0, at(-1, 1), z0 + C],
        d = [x0 + C, at(1, 1), z0 + C],
        e = [x0 + C, at(1, -1), z0];
      quad(a, b, d, e, hue(i, j));
      const wall = (p, q, ni, nj) => {
        const g = i + ni < 0 || j + nj < 0 || i + ni >= N || j + nj >= N ? Math.min(h, 0) - 1.4 : y(i + ni, j + nj);
        if (h - g > 0.55) quad([p[0], g, p[2]], [q[0], g, q[2]], q, p, hue(i, j, 1));
      };
      wall(b, d, 0, 1);
      wall(d, e, 1, 0);
      wall(e, a, 0, -1);
      wall(a, b, -1, 0);
    }
  const G = new T3.BufferGeometry();
  G.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
  G.setAttribute('color', new T3.Float32BufferAttribute(Q, 3));
  G.computeVertexNormals();
  const m = new T3.Mesh(G, new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }));
  m.receiveShadow = true;
  /* 한 칸이 1m */ m.material.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 at;').replace('#include <begin_vertex>', '#include <begin_vertex>\nat=position;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 at;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 q=abs(fract(at.xz)-.5);float w=max(fwidth(at.x),fwidth(at.z));diffuseColor.rgb*=1.-.2*step(.5-max(.012,w*.6),max(q.x,q.y));vec2 c=floor(at.xz*4.);diffuseColor.rgb*=.985+.03*fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);');
  };
  land.add(m);
};
const wet = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshLambertMaterial({ color: HUE.water, transparent: true, opacity: 0.5, depthWrite: false }), 1024);
wet.frustumCulled = false;
sc.add(wet);
const pour = (W, low, N, C) => {
  const M = new T3.Matrix4();
  let n = 0;
  for (let c = 0; c < N * N; c++)
    if (W[c] > 0.004) {
      M.makeScale(C, W[c], C).setPosition(((c % N) + 0.5) * C - (N * C) / 2, low[c] + W[c] / 2, (Math.floor(c / N) + 0.5) * C - (N * C) / 2);
      wet.setMatrixAt(n++, M);
    }
  wet.count = n;
  wet.instanceMatrix.needsUpdate = true;
};

/* ---------- 세계를 화면에 맞춘다 ---------- */
const hold = new T3.Group(),
  made = new Map(),
  folk = new Map(),
  forms = new Map(),
  pegs = new T3.InstancedMesh(geo.ball, new T3.MeshLambertMaterial({ color: '#2c2a30' }), 64);
pegs.frustumCulled = false;
sc.add(hold, pegs);
const flames = [],
  flameMat = [new T3.MeshBasicMaterial({ color: '#ff7a2a' }), new T3.MeshBasicMaterial({ color: '#ffc14a' }), new T3.MeshBasicMaterial({ color: '#fff0b0' })],
  glow = [0, 1, 2].map(() => new T3.PointLight('#ff8a3c', 0, 6, 1.6));
for (let i = 0; i < 90; i++) {
  const x = new T3.Mesh(geo.ball, flameMat[i % 3]);
  x.visible = false;
  flames.push({ x, life: 0 });
  sc.add(x);
}
sc.add(...glow);
let hot = false; // 온도 보기
const WARM = [[-20, '#3a53c4'], [10, '#4d8fd0'], [25, '#7fae8c'], [40, '#d9c25a'], [60, '#e8903c'], [100, '#d9482b'], [300, '#ff6a2a'], [800, '#ffe08a']],
  byHeat = (T) => {
    const i = Math.max(1, WARM.findIndex(([t]) => t >= T));
    const [a, b] = T >= 800 ? [WARM[7], WARM[7]] : [WARM[i - 1], WARM[i]];
    return new T3.Color(a[1]).lerp(new T3.Color(b[1]), b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (T - a[0]) / (b[0] - a[0]))));
  };
const tone = (mat, o, kind) => {
  mat.color.set(hot ? byHeat(o.heat) : hueOf(kind, o));
  if (!hot && o.burnt) mat.color.lerp(new T3.Color('#2b2526'), Math.min(1, o.burnt * 1.2));
  if (!hot && o.wet > 0.02) mat.color.multiplyScalar(0.75);
  mat.emissive?.set(!hot && o.heat > 480 ? '#c43a12' : '#000000');
  if (mat.emissive && o.heat > 480) mat.emissiveIntensity = Math.min(1.2, (o.heat - 480) / 300);
};
const show = (F) => {
  for (const k in F.news) forms.set(String(k), F.news[k]);
  const live = new Set();
  for (const o of F.things) {
    live.add(o.k);
    let x = made.get(o.k);
    const f = forms.get(String(o.f)),
      sort = o.pool ? 'pool' : o.fill ? 'fill' : String(o.f);
    if (!x || x.sort !== sort) {
      if (x) hold.remove(x.g);
      const mat = new T3.MeshLambertMaterial();
      if (o.pool || o.fill) (mat.transparent = true), (mat.opacity = 0.8);
      const g = new T3.Group();
      g.add(o.pool ? mesh(geo.disc, mat, false) : o.fill ? mesh(geo.disc, mat, false) : shape(f, mat));
      x = { g, mat, sort, kind: f.kind };
      g.userData.k = o.k;
      made.set(o.k, x);
      hold.add(g);
    }
    if (o.pool) x.g.children[0].scale.set(Math.max(0.05, o.pool), 0.012, Math.max(0.05, o.pool));
    if (o.fill) x.g.children[0].scale.set(o.fill[0] / 2, o.fill[1], o.fill[2] / 2), x.g.children[0].position.set(0, o.fill[1] / 2 + 0.01, 0);
    tone(x.mat, o, x.kind);
    x.o = o;
  }
  for (const [k, x] of made) if (!live.has(k)) hold.remove(x.g), made.delete(k);
  const men = new Set();
  F.people.forEach((o, i) => {
    men.add(o.k);
    let B = folk.get(o.k);
    if (!B) {
      B = person(o, i);
      B.g.userData.k = o.k;
      folk.set(o.k, B);
      hold.add(B.g);
    }
    B.o = o;
  });
  for (const [k, B] of folk) if (!men.has(k)) hold.remove(B.g), folk.delete(k);
};
const qa = new T3.Quaternion(),
  qb = new T3.Quaternion(),
  /* 1초 안의 자리. 가는 동안의 자리도 엔진이 적은 것이다 */ along = (g, a, b, f, dt) => {
    const L = [...a.put, b?.put[0] ?? a.put[0]],
      u = f * (L.length - 1),
      i = Math.min(L.length - 2, Math.floor(u)),
      p = L[i],
      q = L[i + 1],
      v = u - i;
    g.position.set(...p[0].map((x, j) => mix(x, q[0][j], v)));
    qa.set(...p[1]);
    qb.set(...q[1]);
    g.quaternion.copy(qa.slerp(qb, v));
  };

/* ---------- 때 ---------- */
let W,
  meta,
  list = [],
  room,
  opt = {},
  runId = 0,
  Q = [],
  now = null,
  f = 0,
  play = true,
  speed = 1,
  busy = false,
  done = false,
  pick = null,
  last = null;
const SPEED = [1, 5, 30, 120, 600];
const ask = () => {
  if (busy || done || !room) return;
  const want = Math.max(4, speed * 1.2);
  if (Q.length * skip() > want) return;
  busy = true;
  W.postMessage({ do: 'run', run: runId, n: Math.max(4, speed), skip: skip() });
};
const skip = () => (speed <= 5 ? 1 : speed <= 30 ? 3 : speed <= 120 ? 12 : 60);
const clock = (s) => (room.id === 'day' ? ((t) => `${String(Math.floor(t / 3600) % 24).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`)(now.t) : s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`);
const light = (t) => {
  const h = (t / 3600) % 24,
    d = Math.max(0, Math.sin(((h - 6) / 12.5) * Math.PI)),
    k = room.id === 'day' || room.set !== '마음' ? Math.min(1, d * 2.2) : 1;
  sun.intensity = 0.25 + 2.5 * k;
  sky.intensity = 0.55 + 0.95 * k;
  sun.color.set(d < 0.35 && k < 1 ? (d === 0 ? '#8fa6e0' : '#ffb27a') : '#ffe2b8');
  SKY.set('#c9dcd6').lerp(new T3.Color('#2a3150'), 1 - k);
  sc.fog.color.copy(SKY);
};
const start = (id, o) => {
  room = list.find((r) => r.id === id) ?? list[0];
  opt = { ...room.first, ...o };
  runId++;
  Q = [];
  now = null;
  f = 0;
  done = false;
  busy = true;
  pick = null;
  speed = room.fast ?? 1;
  play = true;
  hold.clear();
  made.clear();
  folk.clear();
  forms.clear();
  $('#wait').hidden = false;
  $('#wait p').textContent = '세계를 세우고 있습니다';
  W.postMessage({ do: 'open', id: room.id, o: opt });
  eye.at.set(...room.eye.at);
  eye.far = room.eye.far;
  eye.yaw = room.eye.yaw;
  eye.pitch = 0.42;
  head();
  try {
    history.replaceState(null, '', '#' + room.id);
  } catch {}
};

/* ---------- 눈 ---------- */
const eye = { at: V([0, 0, 0]), far: 8, yaw: 0.5, pitch: 0.42 },
  ptr = new Map();
let moved = 0,
  pinch = 0;
cv.addEventListener('pointerdown', (e) => (cv.setPointerCapture(e.pointerId), ptr.set(e.pointerId, [e.clientX, e.clientY]), (moved = ptr.size > 1 ? 99 : 0), (pinch = 0)));
cv.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  p[0] = e.clientX;
  p[1] = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 1) {
    eye.yaw -= dx * 0.007;
    eye.pitch = Math.max(0.05, Math.min(1.45, eye.pitch + dy * 0.005));
  } else {
    const [a, b] = [...ptr.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) eye.far = Math.max(1.5, Math.min(26, (eye.far * pinch) / d));
    pinch = d;
    const k = (eye.far * 0.0008);
    eye.at.add(V([-dx * k * Math.cos(eye.yaw), dy * k, dx * k * Math.sin(eye.yaw)]));
  }
});
const lift = (e) => {
  if (ptr.delete(e.pointerId) && moved < 8 && !ptr.size && e.type === 'pointerup') tap(e.clientX, e.clientY);
  pinch = 0;
};
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', (e) => (e.preventDefault(), (eye.far = Math.max(1.5, Math.min(26, eye.far * Math.exp(e.deltaY * 0.001))))), { passive: false });
const ray = new T3.Raycaster(),
  tap = (x, y) => {
    const b = cv.getBoundingClientRect();
    ray.setFromCamera(new T3.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), cam);
    const h = ray.intersectObjects(hold.children, true)[0];
    let g = h?.object;
    while (g && !g.userData.k) g = g.parent;
    pick = g?.userData.k ?? null;
    if (pick) W.postMessage({ do: 'ask', k: pick });
    else $('#card').hidden = true;
  };
const fit = () => {
  const b = cv.parentElement.getBoundingClientRect(),
    w = Math.max(1, b.width),
    h = Math.max(1, b.height),
    px = Math.min(w, h) < 520 ? 2 : 2.5,
    a = Math.round(w / px * Math.min(1.5, devicePixelRatio > 1.5 ? 1.35 : 1)),
    c = Math.round((a * h) / w);
  gl.setPixelRatio(1);
  gl.setSize(a, c, false);
  RT.setSize(a, c);
  post.uniforms.px.value.set(1 / a, 1 / c);
  cam.aspect = w / h;
  /* 세로로 긴 화면에서는 물러나 옆이 안 잘리게 한다 */ eye.back = Math.max(1, 1.12 / cam.aspect);
  cam.updateProjectionMatrix();
};
new ResizeObserver(fit).observe(cv.parentElement);

/* ---------- 판 ---------- */
const head = () => {
  $('#name').textContent = room.name;
  $('#say').textContent = room.say;
  $('#look').textContent = room.look;
  $('#picks').replaceChildren(
    ...room.pick.map(([k, name, L]) =>
      el(
        'fieldset',
        {},
        el('legend', { textContent: name }),
        ...L.map(([say, v]) => el('button', { textContent: say, ariaPressed: String(opt[k] === v), onclick: () => (keep(), start(room.id, { ...opt, [k]: v })) })),
      ),
    ),
  );
  $('#rooms').replaceChildren(
    ...[...new Set(list.map((r) => r.set))].map((s) =>
      el('section', {}, el('h2', { textContent: s }), ...list.filter((r) => r.set === s).map((r) => el('button', { textContent: r.name, ariaPressed: String(r === room), onclick: () => (keep(), (document.body.dataset.list = ''), start(r.id)) }))),
    ),
  );
  bar();
};
const bar = () => {
  $('#play').textContent = done ? '다시' : play ? '멈춤' : '재생';
  $('#speed').replaceChildren(...SPEED.map((v) => el('button', { textContent: v + '배', ariaPressed: String(v === speed), onclick: () => ((speed = v), (Q = Q.slice(0, 2)), bar()) })));
};
/* 까닭을 바꿔 본 것끼리 나란히 */ const past = {};
const keep = () => {
  if (!now || now.s < 2) return;
  const L = (past[room.id] ??= []),
    key = JSON.stringify(opt),
    say = room.pick.map(([k, , P]) => P.find(([, v]) => v === opt[k])?.[0]).join(' · ');
  const i = L.findIndex((o) => o.key === key),
    o = { key, say, s: now.s, tell: now.tell };
  i < 0 ? L.push(o) : (L[i] = o);
};
const logs = () => {
  const L = past[room.id] ?? [];
  $('#past').hidden = !L.length;
  $('#past ul').replaceChildren(...L.map((o) => el('li', {}, el('b', { textContent: o.say }), ` ${o.s < 60 ? o.s + '초' : Math.round(o.s / 60) + '분'}: ` + o.tell.map((a) => a.join(' ')).join(', '))));
};
const PART = { arm: '팔', leg: '다리', head: '머리', body: '몸', trunk: '몸통', torso: '몸통', chest: '가슴' };
const told = (q) => {
  const c = $('#card');
  if (q.k !== pick) return;
  if (q.gone) return void (c.hidden = true);
  const B = folk.get(q.k)?.o,
    x = made.get(q.k)?.o,
    rows = [];
  if (B) {
    rows.push(['하는 일', B.act + (B.why ? ` (${B.why})` : '')], ['키와 무게', `${B.tall}m · ${B.kg}kg`]);
    const H = Object.entries(B.hurt);
    if (H.length) rows.push(['상처', H.map(([a, v]) => `${PART[a] ?? a} ${v}`).join(', ')]);
    if (B.pain) rows.push(['덴 아픔', B.pain]);
    for (const [n, v] of q.knows ?? []) rows.push([n, v]);
  } else {
    rows.push(['무게', `${q.kg}kg`], ['온도', `${q.heat}도`]);
    if (x?.wet) rows.push(['젖음', `${Math.round(x.wet * 100)}%`]);
    if (x?.fire !== undefined) rows.push(['불', `${x.fire}W`]);
    if (q.of.length) rows.push(['성분', q.of.map(([n, v]) => `${n} ${Math.round(v * 100)}%`).join(', ')]);
  }
  c.replaceChildren(
    el('h3', { textContent: B ? `${B.key}번 사람` : q.kind }),
    el('dl', {}, ...rows.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])),
    ...(B ? [el('div', { className: 'felt' }, ...Object.entries(B.g).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => el('span', {}, n, ((i) => ((i.style.width = v + '%'), el('i', {}, i)))(el('b')), String(v))))] : []),
  );
  c.hidden = false;
};
const tags = $('#tags'),
  label = new Map();
const names = () => {
  const b = cv.getBoundingClientRect(),
    v = new T3.Vector3(),
    on = new Set();
  for (const [k, B] of folk) {
    let e = label.get(k);
    if (!e) label.set(k, (e = el('span'))), tags.append(e);
    on.add(k);
    v.copy(B.g.position);
    v.y += (B.lie > 0.5 ? 0.5 : B.o.pose === 'sit' ? 1.05 : 1.85) * B.h;
    v.project(cam);
    const s = B.o.act + (B.o.why ? ` · ${B.o.why}` : '');
    if (e.textContent !== s) e.textContent = s;
    e.style.transform = `translate(${((v.x + 1) / 2) * b.width}px,${((1 - v.y) / 2) * b.height}px) translate(-50%,-100%)`;
    e.hidden = v.z > 1;
  }
  for (const [k, e] of label) if (!on.has(k)) e.remove(), label.delete(k);
};

/* ---------- 도는 것 ---------- */
let was = performance.now(),
  shownAt = -1;
const tick = (t) => {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (t - was) / 1000);
  was = t;
  if (now) {
    if (play && !done) {
      const gap = Q[0] ? Math.max(1, Q[0].s - now.s) : 1;
      f += (dt * speed) / gap;
      while (f >= 1 && Q.length) {
        now = Q.shift();
        show(now);
        pour(now.water, meta.low, meta.N, meta.C);
        f -= 1;
        if (now.s >= room.run) (done = true), (f = 0), keep(), logs(), bar();
      }
      if (f > 1) f = 1;
      ask();
    }
    const nx = Q[0],
      nT = nx && new Map(nx.things.map((o) => [o.k, o])),
      nP = nx && new Map(nx.people.map((o) => [o.k, o])),
      gap = nx ? nx.s - now.s : 1;
    for (const [k, x] of made) along(x.g, x.o, gap === 1 ? nT?.get(k) : undefined, Math.min(f, 1), dt);
    for (const [k, B] of folk) {
      const b = B.g.position.clone(),
        n = nP?.get(k);
      along(B.g, B.o, n, Math.min(f, 1), dt);
      const go = n ? Math.hypot(n.put[0][0][0] - B.o.put[0][0][0], n.put[0][0][2] - B.o.put[0][0][2]) / gap : 0,
        inv = B.g.quaternion.clone().invert(),
        hands = B.o.held.map((h) => made.get(h)?.g).filter(Boolean).map((g) => g.position.clone().sub(B.g.position).applyQuaternion(inv).divideScalar(B.h));
      poseTo(B, B.o, play && !done ? go * Math.min(speed, 3) : 0, dt, hands);
    }
    /* 이은 데 */ let n = 0;
    const M = new T3.Matrix4(),
      p = new T3.Vector3();
    for (const [a, pa] of now.joins) {
      const g = made.get(a)?.g;
      if (!g || n > 60) continue;
      p.set(...pa).applyQuaternion(g.quaternion).add(g.position);
      pegs.setMatrixAt(n++, M.makeScale(0.045, 0.045, 0.045).setPosition(p));
    }
    pegs.count = n;
    pegs.instanceMatrix.needsUpdate = true;
    /* 불꽃: 세기만큼 높고 많다 */ const F = [...made.values()].filter((x) => x.o.fire !== undefined);
    glow.forEach((l, i) => {
      const x = F[i];
      l.intensity = x ? Math.min(14, 2 + Math.sqrt(x.o.fire) * 0.12) * (0.9 + Math.random() * 0.2) : 0;
      if (x) l.position.copy(x.g.position).add(V([0, 0.5, 0]));
    });
    for (const q of flames) {
      q.life -= dt * 1.7;
      if (q.life <= 0 && F.length && !(play === false)) {
        const x = F[(Math.random() * F.length) | 0],
          pow = Math.sqrt(Math.max(200, x.o.fire)) / 100,
          bb = (x.bb ??= new T3.Box3().setFromObject(x.g)).clone();
        x.bb = new T3.Box3().setFromObject(x.g);
        q.life = 0.5 + Math.random() * 0.5;
        q.size = 0.05 + Math.min(0.16, pow * 0.09) * (0.5 + Math.random() * 0.6);
        q.up = 0.35 + pow * 0.7;
        q.x.position.set(mix(bb.min.x, bb.max.x, 0.15 + Math.random() * 0.7), mix(bb.min.y, bb.max.y, 0.6 + Math.random() * 0.4), mix(bb.min.z, bb.max.z, 0.15 + Math.random() * 0.7));
      }
      q.x.visible = q.life > 0 && F.length > 0;
      if (q.x.visible) {
        q.x.position.y += q.up * dt;
        const s = q.size * Math.min(1, q.life * 1.6);
        q.x.scale.set(s * 0.8, s * 1.4, s * 0.8);
      }
    }
    light(now.t);
    if (now.s !== shownAt || last !== runId) {
      shownAt = now.s;
      last = runId;
      $('#clock').textContent = clock(now.s);
      $('#tell').replaceChildren(...now.tell.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: String(b) })]));
      if (pick) W.postMessage({ do: 'ask', k: pick });
    }
  }
  if (room?.eye.follow && now && ptr.size === 0) {
    const B = [...folk.values()][0];
    if (B) eye.at.lerp(V([B.g.position.x, B.g.position.y + 0.8, B.g.position.z]), 1 - Math.exp(-dt * 3));
  }
  const back = eye.far * (eye.back ?? 1);
  cam.position.set(eye.at.x + Math.sin(eye.yaw) * Math.cos(eye.pitch) * back, eye.at.y + Math.sin(eye.pitch) * back, eye.at.z + Math.cos(eye.yaw) * Math.cos(eye.pitch) * back);
  cam.lookAt(eye.at);
  sun.target.position.copy(eye.at);
  sun.position.set(eye.at.x + 6, eye.at.y + 11, eye.at.z + 5);
  if (now) names();
  gl.setRenderTarget(RT);
  gl.render(sc, cam);
  gl.setRenderTarget(null);
  gl.render(sheet, flat);
};

/* ---------- 엔진을 부른다 ---------- */
const boot = async () => {
  const r = await fetch('world.js'),
    all = 2300000,
    L = [];
  let n = 0;
  for (const rd = r.body.getReader(); ; ) {
    const { done, value } = await rd.read();
    if (done) break;
    L.push(value);
    n += value.length;
    $('#wait p').textContent = `엔진을 받고 있습니다 ${Math.min(99, Math.round((n / all) * 100))}%`;
  }
  W = new Worker(URL.createObjectURL(new Blob(L, { type: 'text/javascript' })), { type: 'module' });
  W.onerror = (e) => (($('#wait').hidden = false), ($('#wait p').textContent = '엔진을 띄우지 못했습니다: ' + (e.message ?? '')));
  W.onmessage = ({ data: q }) => {
    if (q.do === 'list') {
      list = q.list;
      $('#at').textContent = q.at;
      start(location.hash.slice(1));
    } else if (q.do === 'open') {
      if (q.id !== room.id) return;
      meta = q;
      lay(q.N, q.C, q.low);
      now = q.frame;
      show(now);
      pour(now.water, q.low, q.N, q.C);
      busy = false;
      $('#wait').hidden = true;
      logs();
      head();
    } else if (q.do === 'frames') {
      if (q.run !== runId) return;
      busy = false;
      Q.push(...q.L);
    } else if (q.do === 'told') told(q);
    else if (q.do === 'broke') {
      busy = false;
      done = true;
      $('#wait').hidden = false;
      $('#wait p').textContent = '이 장면에서 엔진이 멈췄습니다: ' + q.say;
      bar();
    }
  };
  W.postMessage({ do: 'list' });
};
$('#play').onclick = () => (done ? (keep(), start(room.id, opt)) : ((play = !play), bar()));
$('#again').onclick = () => (keep(), start(room.id, opt));
$('#open').onclick = () => (document.body.dataset.list = document.body.dataset.list ? '' : '1');
$('#heat').onclick = (e) => {
  hot = !hot;
  e.currentTarget.ariaPressed = String(hot);
  for (const x of made.values()) tone(x.mat, x.o, x.kind);
};
addEventListener('hashchange', () => list.some((r) => r.id === location.hash.slice(1)) && location.hash.slice(1) !== room.id && start(location.hash.slice(1)));
window.rooms = { start, get now() { return now; }, get done() { return done; }, eye, set speed(v) { speed = v; bar(); }, get list() { return list; } };
requestAnimationFrame(tick);
boot().catch((e) => ($('#wait p').textContent = '불러오지 못했습니다: ' + e.message));
