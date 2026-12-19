// 장소와 이번 방문의 세계 번호를 함께 쓴다. 주민은 엔진의 개체 번호, 건물은 월드의 집 번호다.
// 뷰에서 무엇을 눌렀는지와, 그 대상에 대해 무엇을 할 수 있는지 분리한다.
export function villageTargets(place, world, actors, townsfolk) {
  if (world.kind !== 'village') return [];
  const key = { place, seq: world.seq };
  const targets = world.houses.map((h, index) => ({
    key: { ...key, kind: 'building', index }, x: h.x + h.w / 2, z: h.y + h.h / 2, house: h,
  }));
  for (const a of actors) if (!a.dead && a.kind === townsfolk) {
    targets.push({ key: { ...key, kind: 'resident', id: a.id }, x: a.x, z: a.z });
  }
  return targets;
}

export function resolveTarget(targets, key) {
  return targets.find(({ key: t }) => t.place === key.place && t.seq === key.seq && t.kind === key.kind &&
    (t.kind === 'resident' ? t.id === key.id : t.index === key.index));
}

// 가까운 주민과 마법사를 나란히 담되 앞에 벽이 오는 방향을 피한다. 실제 좌표는 그대로 둔다.
export function villageShot(player, targets, heightAt) {
  const distance = t => Math.hypot(t.x - player.x, t.z - player.z);
  const people = targets.filter(t => !t.house).sort((a, b) => distance(a) - distance(b));
  const near = people.find(t => distance(t) > 1.15) || people[0] || player;
  const x = (player.x + near.x) / 2, z = (player.z + near.z) / 2;
  let best = -Infinity, yaw = 0;
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24, dx = Math.sin(angle), dz = Math.cos(angle);
    const side = p => (p.x - x) * dz - (p.z - z) * dx;
    const depth = p => (p.x - x) * dx + (p.z - z) * dz;
    let score = Math.min(2.6, Math.abs(side(near) - side(player))) * 2;
    score += Math.cos(angle - player.face);
    for (const p of [player, near]) {
      for (let d = .4; d <= 9; d += .24) {
        if (heightAt(p.x + d * dx, p.z + d * dz) > .2 + d * .24) { score -= 10; break; }
      }
    }
    for (const t of targets) {
      const a = Math.abs(side(t)), d = depth(t);
      if (t.house) {
        const r = (Math.abs(dz) * t.house.w + Math.abs(dx) * t.house.h) / 2;
        if (d > 0 && d < 15 && a < r + 1.6) score -= 9;
        if (d < 0 && a < r) score += Math.max(0, 4 - Math.abs(d + 9) * .4 - a * .25);
      } else if (t !== near) {
        for (const p of [player, near]) {
          const across = Math.abs(side(t) - side(p)), ahead = d - depth(p);
          if (across < .67 && ahead > 0 && ahead < 5) score -= (1 - across / .67) * 13;
        }
      }
    }
    if (score > best) { best = score; yaw = angle; }
  }
  return { x, z, yaw, width: Math.max(5.6, distance(near) + 3.1), resident: near.key };
}

// 지붕은 격자에 쓰지 않는다. 모든 지붕을 인스턴스 한 묶음으로 그리고 클릭한 면에서 집 번호를 찾는다.
export function roofLayer(THREE, scene, material, cellSize) {
  let mesh;
  const owners = [], matrix = new THREE.Matrix4();
  function clear() {
    if (mesh) { scene.remove(mesh); mesh.dispose?.(); mesh = null; }
    owners.length = 0;
  }
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  return {
    clear,
    build(houses, heightAt, player) {
      clear();
      const blocks = [];
      houses.forEach((h, index) => {
        if (player.x >= h.x && player.x <= h.x + h.w && player.z >= h.y && player.z <= h.y + h.h) return;
        // 벽을 모두 잃은 건물 위에는 지붕을 띄우지 않는다.
        let top = 0;
        for (let x = h.x; x < h.x + h.w; x += cellSize) for (let z = h.y; z < h.y + h.h; z += cellSize) {
          if (x === h.x || z === h.y || x + cellSize >= h.x + h.w || z + cellSize >= h.y + h.h)
            top = Math.max(top, heightAt(x, z));
        }
        if (!top) return;
        const alongX = h.door === 's' || h.door === 'n';
        const span = (alongX ? h.h : h.w) + .6, rows = Math.ceil(span / .64);
        for (let j = 0; j <= rows; j++) {
          const depth = j === rows ? .32 : span * (1 - j / rows);
          matrix.makeScale(alongX ? h.w + .6 : depth, .18, alongX ? depth : h.h + .6);
          matrix.setPosition(h.x + h.w / 2, Math.min(top, h.height * cellSize) + .06 + j * .156, h.y + h.h / 2);
          blocks.push(matrix.clone()); owners.push(index);
        }
      });
      if (!blocks.length) return;
      mesh = new THREE.InstancedMesh(geometry, material, blocks.length);
      blocks.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.receiveShadow = mesh.castShadow = true;
      mesh.name = 'village-roofs';
      scene.add(mesh);
    },
    show(on) { if (mesh) mesh.visible = on; },
    hit(ray) {
      if (!mesh?.visible) return;
      const hit = ray.intersectObject(mesh, false)[0];
      if (hit) return { index: owners[hit.instanceId], distance: hit.distance };
    },
  };
}
