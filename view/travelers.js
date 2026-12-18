// 64px 한 칸. 앞걸음 2장과 뒷걸음 2장을 좌우로 뒤집어 쓴다.
// 바닥의 중심, 움직임과 공격 시점은 수신한 개체를 따른다.
const loader = new THREE.TextureLoader();
function atlas(file) {
  const tex = loader.load(new URL('./art/' + file, import.meta.url).href);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}
const folk = atlas('cast.webp');
const beasts = atlas('cast-beasts.webp');

// 같은 칸을 쓰는 모든 개체가 텍스처와 정점을 공유한다.
// 발이 닿는 줄은 걸음마다 다르므로 그 줄을 기준으로 세운다.
function pose(row, col, foot) {
  const g = new THREE.PlaneGeometry(1, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (col + uv.getX(i)) / 4, (3 - row + uv.getY(i)) / 4);
  }
  return g.translate(0, foot / 64 - .5, 0);
}
function sheet(map, row, size, radius, feet) {
  return { map, size, radius, poses: feet.map((foot, i) => pose(row, i, foot)) };
}
const figures = {
  wizard: sheet(folk, 0, 1.64, .33, [61, 61, 61, 62]),
  villager: sheet(folk, 1, 1.21, .26, [61, 62, 62, 62]),
  archer: sheet(folk, 2, 1.27, .27, [61, 61, 62, 62]),
  knight: sheet(folk, 3, 1.33, .31, [60, 59, 61, 61]),
  wolf: sheet(beasts, 0, 1.13, .34, [59, 56, 58, 54]),
  boar: sheet(beasts, 1, 1.15, .38, [57, 54, 57, 54]),
  alpha: sheet(beasts, 2, 1.24, .38, [59, 54, 57, 54]),
  den: sheet(beasts, 3, 1.96, .82, [54]),
};
const shadowShape = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const shade = new THREE.MeshBasicMaterial({ color: 0x281a30, transparent: true, opacity: .41, depthWrite: false });
const jewel = new THREE.PlaneGeometry(.068, .068).rotateZ(Math.PI / 4);

export function createTraveler(e, data, enemy) {
  const wizard = e.kind === 'wizard';
  e.enemy = enemy;
  e.rig = wizard ? 'wizard' : data.rig;
  e.bs = wizard ? .9 : (data.bs || .85);
  const art = figures[e.kind] || figures[e.rig] || figures.villager;
  const m = e.m = new THREE.Group();
  const body = new THREE.Mesh(art.poses[0], new THREE.MeshBasicMaterial({ map: art.map, alphaTest: .44 }));
  const shadow = new THREE.Mesh(shadowShape, shade);
  shadow.position.y = .014;
  shadow.scale.setScalar(art.radius);
  m.add(shadow, body);
  e.parts = { art, body, shadow, right: false, back: false };
  e.oh = 1.3 * e.bs * art.size;
  if (wizard) {
    e.orb = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const stone = new THREE.Mesh(jewel, e.orb);
    body.add(stone);
    e.parts.stone = stone;
  }
}

export function disposeTraveler(e) {
  e.parts.body.material.dispose();
  if (e.orb) e.orb.dispose();
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const pulse = (time, duration) => Math.sin(Math.PI * clamp01(time / duration));
export function animateTraveler(e, dt, cam) {
  const m = e.m, p = e.parts, { body, shadow, art, stone } = p;
  const still = art.poses.length === 1;
  // 직교 카메라의 수평 방향으로 세운다. 땅과 벽의 깊이 검사는 그대로 받는다.
  const view = cam.matrixWorld.elements;
  const horizontal = Math.hypot(view[8], view[10]) || 1;
  m.rotation.y = Math.atan2(view[8], view[10]);
  m.position.set(e.x, 0, e.z);
  if (e.dead) {
    e.deadT += dt;
    const fall = clamp01(e.deadT * 4);
    if (stone) stone.visible = false;
    body.rotation.z = (p.right ? -1 : 1) * fall * 1.43;
    body.position.y = .13 * fall;
    m.position.y = -.6 * Math.max(0, e.deadT - 6);
    body.material.color.setScalar(1 - fall * .38);
    shadow.visible = e.deadT < 6;
    return;
  }
  const delta = e.face - e.ang;
  e.ang += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 12);
  const face = e.ang - m.rotation.y;
  if (!still && Math.abs(Math.sin(face)) > .075) p.right = Math.sin(face) > 0;
  if (!still && Math.abs(Math.cos(face)) > .075) p.back = Math.cos(face) < 0;
  const sign = p.right ? 1 : -1;
  e.anim += dt * (2 + e.mv * 3.2);
  const pace = still ? 0 : clamp01(e.mv / 1.5);
  const walk = Math.sin(e.anim);
  const stride = walk * pace;
  const col = (p.back ? 2 : 0) + (stride < -.04 ? 1 : 0);
  body.geometry = art.poses[col];
  const g = Math.min(1, e.grow) - 1;
  m.scale.setScalar(Math.max(.01, e.bs * (1 + 2.2 * g ** 3 + 1.2 * g ** 2)));
  e.flash = Math.max(0, e.flash - dt);
  e.swing = Math.max(0, e.swing - dt);
  e.lunge = Math.max(0, e.lunge - dt);
  e.castT = Math.max(0, e.castT - dt);
  const bite = pulse(e.lunge, .25), swing = pulse(e.swing, .3), cast = pulse(e.castT, .25);
  const reach = .35 * bite + .15 * swing;
  m.position.x += Math.sin(e.ang) * reach;
  m.position.z += Math.cos(e.ang) * reach;
  const windup = e.label === 'windup', stunned = e.label === 'stun';
  const hop = .078 * Math.abs(stride);
  const tilt = windup ? -.09 : .19 * swing + .11 * bite + .17 * cast;
  const lift = still ? 0 : .017 * walk + hop;
  body.position.y = lift + .09 * bite;
  body.rotation.z = -.032 * stride - sign * tilt + (stunned ? .1 * Math.sin(e.anim * 5) : 0);
  body.scale.set(-sign * art.size, art.size * (windup ? .86 : 1) / horizontal, 1);
  shadow.visible = true;
  shadow.scale.setScalar(art.radius * (1 - hop * 1.5));
  const hurt = e.flash / .15;
  body.material.color.setRGB(1 + hurt + (windup ? .42 : 0), 1 - .65 * hurt, 1 - .7 * hurt);
  if (stone) {
    stone.visible = cast > 0 || e.orb.color.getHex() !== 0xffffff;
    stone.position.set(p.back ? -.28 : -.29, (col === 1 ? 34 : 35) / 64, .008);
    stone.scale.setScalar(1 + 1.45 * cast);
  }
}
