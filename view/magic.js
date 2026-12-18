// 발사체의 좌표와 수명은 엔진이 정한다. 모양과 빛만 뷰에서 만든다.
export function createMagic(scene, ctex) {
  const PI = Math.PI,
    R = Math.random,
    UP = new THREE.Vector3(0, 1, 0);
  const ember = ctex(16, 16, (g) => {
    const colors = ['', '#aa2940', '#ff622a', '#ffbe36', '#fff78f', '#fffff0'];
    const rows = [
      '         1',
      '       12   1',
      '   1  122  12',
      '  12 1232122',
      '  122233322  1',
      ' 122333433221',
      ' 122343343321',
      '12334344443321',
      '12334445444321',
      '12344455544321',
      ' 1234455543321',
      ' 123344444321',
      '  12233333221',
      '   112222211',
      '     11111',
    ];
    rows.forEach((row, y) =>
      [...row].forEach((p, x) => {
        if (+p) {
          g.fillStyle = colors[p];
          g.fillRect(x + 1, y, 1, 1);
        }
      }),
    );
  });
  const ballMat = new THREE.SpriteMaterial({ map: ember, alphaTest: 0.3 });
  function flame() {
    const m = new THREE.Sprite(ballMat);
    m.scale.set(0.78, 0.78, 1);
    return m;
  }
  const shaft = new THREE.Group();
  function addArrowPart(geo, color, offset) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    m.position.z = offset;
    shaft.add(m);
    return m;
  }
  addArrowPart(new THREE.BoxGeometry(0.037, 0.037, 0.49), 0x49223b, 0);
  addArrowPart(new THREE.ConeGeometry(0.089, 0.18, 4), 0xe1e9ec, 0.21).rotation.x = PI / 2;
  addArrowPart(new THREE.BoxGeometry(0.112, 0.046, 0.103), 0xc84739, -0.19);
  addArrowPart(new THREE.BoxGeometry(0.088, 0.05, 0.047), 0xffd04d, -0.13);
  const ballV = new Map(),
    arrowV = new Map();
  function sync(table, rows, make) {
    const active = new Set();
    for (const [id, x, y, z, ux, uz] of rows) {
      active.add(id);
      let obj = table.get(id);
      if (!obj) {
        obj = { m: make() };
        scene.add(obj.m);
        table.set(id, obj);
      }
      obj.x = x;
      obj.y = y;
      obj.z = z;
      obj.m.position.set(x, y, z);
      if (table === arrowV) obj.m.rotation.y = Math.atan2(ux, uz);
    }
    for (const [id, obj] of table)
      if (!active.has(id)) {
        scene.remove(obj.m);
        table.delete(id);
      }
  }
  function syncMissiles(balls, arrows) {
    sync(ballV, balls, flame);
    sync(arrowV, arrows, () => shaft.clone());
  }
  function clearMissilesV() {
    syncMissiles([], []);
  }
  const bolts = [],
    rings = [];
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true),
    ringGeo = new THREE.RingGeometry(0.9, 1, 24);
  function bolt(a, b, segs, jit, w) {
    const g = new THREE.Group(),
      core = new THREE.MeshBasicMaterial({
        color: 0xf4fdff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      glow = new THREE.MeshBasicMaterial({
        color: 0x7295ff,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    const ps = [a.clone()];
    for (let s = 1; s < segs; s++) {
      const p = a.clone().lerp(b, s / segs);
      p.x += (R() * 2 - 1) * jit;
      p.y += (R() * 2 - 1) * jit * 0.4;
      p.z += (R() * 2 - 1) * jit;
      ps.push(p);
    }
    ps.push(b.clone());
    for (let s = 0; s < ps.length - 1; s++) {
      const p = ps[s],
        q = ps[s + 1],
        d = q.clone().sub(p),
        L = d.length();
      d.normalize();
      for (const [mt, r] of [
        [core, w],
        [glow, w * 3.2],
      ]) {
        const m = new THREE.Mesh(cylGeo, mt);
        m.position.copy(p).add(q).multiplyScalar(0.5);
        m.scale.set(r, L, r);
        m.quaternion.setFromUnitVectors(UP, d);
        g.add(m);
      }
    }
    scene.add(g);
    bolts.push({ g, core, glow, t: 0, life: 0.32 });
  }
  function ring(x, z, col, r0, r1, life, y) {
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.rotation.x = -PI / 2;
    m.position.set(x, y || 0.05, z);
    scene.add(m);
    rings.push({ m, mat, t: 0, life, r0, r1 });
  }
  return { syncMissiles, clearMissilesV, ballV, bolt, ring, bolts, rings };
}
