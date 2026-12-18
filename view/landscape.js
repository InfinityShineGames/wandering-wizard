// 마을과 늑대 숲의 그림. 칸의 유무·높이·내구도는 메시지에서만 받는다.
// 바닥·장식은 충돌, 길 찾기나 조준에 영향을 주지 않는다.
const picture = (path, ready) => {
  const img = new Image();
  img.onload = () => ready(img);
  img.onerror = () => console.warn('풍경 그림을 읽지 못해 기본 무늬를 씁니다.', path.href);
  img.src = path.href;
};
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const texture = (c) => {
  const map = new THREE.CanvasTexture(c);
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapNearestFilter;
  return map;
};
const brush = (g) => (color, x, z, w = 1, h = 1) => {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(z), w, h);
};

// 로비 배경의 풀밭 조각을 섞고, 지면에 꽃·풀·바퀴 자국을 새긴다.
// 판의 처음 한 번만 칠하며, 마을과 숲의 다른 배치는 아래에서 덧그린다.
function paintFields(g, image, width, tp, rnd) {
  const p = brush(g);
  p('#8ca53f', 0, 0, width, width);
  if (image) {
    // 언덕과 나무를 피한 풀밭. 가장자리를 부드럽게 겹친다.
    const pad = canvas(256, 256), q = pad.getContext('2d',{willReadFrequently:true});
    const fade = q.createRadialGradient(128, 128, 80, 128, 128, 128);
    fade.addColorStop(0, '#fff'); fade.addColorStop(1, '#fff0');
    for (let y = 0; y <= width + 140; y += 130) for (let x = 0; x <= width + 140; x += 130) {
      q.globalCompositeOperation = 'copy';
      q.drawImage(image, rnd() * 665, rnd() < .5 ? 111 : 2280, 461, 294, 0, 0, 256, 256);
      q.globalCompositeOperation = 'destination-in';
      q.fillStyle = fade; q.fillRect(0, 0, 256, 256);
      g.drawImage(pad, x - 128, y - 128);
    }
  }
  p('#485a363b', 0, 0, width, width);
  const mid = width / 2 + tp / 2;
  const petals = ['#fffacc', '#ffcf43', '#eed3fc', '#ffa891'];
  for (let i = 0; i < 600; i++) {
    const x = rnd() * width, y = rnd() * width, flower = petals[i % petals.length];
    for (let j = 0; j < 5; j++) {
      const a = x + rnd() * 15, b = y + rnd() * 11;
      p('#38502788', a, b + 1, 4, 2);
      p('#cecf58', a - 1, b - 1, 2, 3);
      if (rnd() < .48) continue;
      p(flower, a, b, 4, 2); p(flower, a + 1, b - 1, 2, 4); p('#ed9b21', a + 1, b);
    }
  }
  // 十자 길. 길 안의 두 줄은 풀잎에 닳아 파인 바퀴 자국이다.
  for (let pass = 0; pass < 2; pass++) {
    g.save();
    if (pass) g.transform(0, 1, 1, 0, 0, 0);
    const half = Math.round(tp * 1.38);
    for (let u = 0; u < width; u += 2) {
      const shift = 3 * Math.sin(u / 88) + 2 * Math.sin(u / 34);
      const crossing = pass && Math.abs(u - mid) < half;
      const center = mid + shift;
      if (!crossing) {
        const rough = Math.floor(rnd() * 7 + 3 * Math.sin(u / 17));
        p('#9d764c99', u, center - half - rough - 3, 2, half * 2 + 6 + rough * 2);
        p('#d79b67', u, center - half - rough, 2, half * 2 + 2 * rough);
        p('#e7ad77', u, center - half + rnd() * 5, 2, 2 * half - 6);
        for (let k = 0; k < 25; k++) {
          const side = rnd() < .5 ? -1 : 1;
          const drift = rnd() * half;
          p(rnd() < .55 ? '#ffe29a50' : '#76404038', u, center + side * drift, 2 + Math.round(rnd() * 6), 2);
        }
      }
      for (const side of [-1, 1]) {
        const v = center + side * tp * .58 + Math.sin(u * .08) + rnd() * 1.4;
        p(crossing ? '#91553740' : '#9c533568', u, v, 2, 3);
        p('#ffe4b274', u, v - 1, 2, 1);
        if (!crossing && rnd() < .28) {
          const edge = center + side * (half + rnd() * 8);
          p('#917550', u, edge, 5, 3); p('#eed69b', u, edge, 4, 2);
          p('#778e2c', u + 5, edge + 1, 2, 4);
        }
      }
    }
    g.restore();
  }
}

function paintCabin(g, house, cell, tp, rnd) {
  const p = brush(g);
  const x = house.x * tp + cell, z = house.y * tp + cell;
  const w = house.w * tp - 2 * cell, h = house.h * tp - 2 * cell;
  if (w <= 0 || h <= 0) return;
  g.save(); g.translate(x, z);
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  p('#4e3026', 0, 0, w, h);
  for (let i = 0; i < h; i += 10) {
    for (let j = -Math.floor(rnd() * 36); j < w; j += 40) {
      p(rnd() < .5 ? '#ba774a' : '#a96744', j, i, 39, 9);
      p('#e59f68', j, i, 39, 1);
      p('#895139', j + 3, i + 2); p('#895139', j + 3, i + 7);
      p('#6e3b2d80', j + 8, i + 5, 6 + Math.floor(rnd() * 18), 1);
    }
  }
  for (let d = 0; d < 14; d += 3) {
    g.strokeStyle = '#34182d26'; g.lineWidth = 3; g.strokeRect(d, d, w - d * 2, h - d * 2);
  }
  // 집 한가운데 황동 무늬가 있는 직물 깔개.
  const rw = Math.min(65, w - 18), rh = Math.min(44, h - 18);
  if (rw > 22 && rh > 22) {
    g.translate((w - rw) / 2, (h - rh) / 2);
    p('#461a30', 0, 0, rw, rh);
    p('#d19954', 2, 2, rw - 4, rh - 4);
    p(house.x % 2 ? '#934139' : '#434262', 4, 4, rw - 8, rh - 8);
    for (let i = 0; i < rh; i += 4) {
      p('#f4ca84', -3, i, 4, 2); p('#f4ca84', rw - 1, i, 4, 2);
    }
    for (const sign of [-1, 1]) for (let i = -8; i <= 8; i += 2) {
      p('#ffdd92', rw / 2 + i, rh / 2 + sign * (8 - Math.abs(i)), 3, 3);
    }
  }
  g.restore();
}

function fields(scene, {WM, TP, C, mulberry}) {
  const width = WM * TP, base = canvas(width, width), layer = canvas(width, width);
  const map = texture(layer), g = layer.getContext('2d',{willReadFrequently:true});
  function plane(size, y, order, material) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(WM / 2, y, WM / 2);
    mesh.receiveShadow = true; mesh.renderOrder = order;
    material.depthWrite = false;
    scene.add(mesh);
  }
  plane(WM, 0, -2, new THREE.MeshLambertMaterial({ map, color: 0xbcc4ca }));
  plane(WM * 5, -.02, -3, new THREE.MeshLambertMaterial({ color: 0x263c31 }));
  let current, image, dirty = true;
  function paintGround(houses) {
    current = houses;
    if (dirty) {
      paintFields(base.getContext('2d',{willReadFrequently:true}), image, width, TP, mulberry(49));
      dirty = false;
    }
    g.drawImage(base, 0, 0);
    const rnd = mulberry(81);
    for (const h of houses) paintCabin(g, h, C * TP, TP, rnd);
    map.needsUpdate = true;
  }
  picture(new URL('./art/meadow.webp', import.meta.url), img => {
    image = img; dirty = true;
    if (current) paintGround(current);
  });
  return paintGround;
}

// 한 칸 크기의 겉면 그림. 윗면·옆면 두 장을 한 장에 넣어 돌과 나뭇결의 방향을 구분한다.
function block(scene, width, type, capacity) {
  const atlas = canvas(32, 16), p = brush(atlas.getContext('2d'));
  if (type === 'stone' || type === 'moss') {
    for (const x of [0, 16]) {
      p('#463949', x, 0, 16, 16);
      p('#736770', x + 1, 1, 14, 14);
      p('#a3988e', x + 1, 1, 13, 12);
      p('#b5aca1', x + 2, 1, 11, 10);
      p('#ead8b7', x + 2, 1, 11, 2); p('#dbc7a8', x + 1, 3, 1, 8);
      p('#8d7c78', x + 11, 9, 3, 3); p('#887976', x + 4, 5, 2, 1);
      p('#c9bca1', x + 8, 8, 3, 1); p('#675968', x + 12, 12, 2, 2);
      if (type === 'moss') {
        p('#637538', x, 0, 9, 3); p('#87973f', x + 1, 0, 4, 6);
        p('#c5d666', x, 0, 5, 2); p('#5c612f', x + 3, 6, 2, 3);
      }
    }
  } else {
    p('#4b272a', 0, 0, 32, 16);
    for (const y of [0, 8]) {
      p('#b46a40', 0, y, 16, 6); p('#eca361', 0, y, 16, 1);
      p('#90472e', 0, y + 5, 16, 2); p('#994a2c', y * .5, y + 3, 7, 1);
      p('#d78a4f', 6 + y * .6, y + 2, 5, 1);
    }
    for (const i of [1, 4, 7]) {
      p(i === 7 ? '#995231' : '#ce8048', 16 + i, i, 16 - 2 * i, 16 - 2 * i);
      p('#f9b763', 16 + i, i, 16 - 2 * i, 1); p('#9e592f', 16 + i, 15 - i, 16 - 2 * i, 1);
    }
    if (type === 'beam') {
      p('#492630', 2, 0, 12, 16); p('#8f4e32', 4, 0, 8, 16); p('#c97e42', 4, 0, 2, 16);
      p('#453339', 2, 2, 12, 4); p('#978178', 3, 2, 10, 1); p('#efbc80', 7, 3, 2, 2);
    } else if (type === 'window') {
      p('#452334', 0, 0, 16, 16);
      p('#ff962e', 2, 2, 12, 12); p('#ffdc68', 3, 5, 10, 9);
      p('#8a452c', 7, 1, 2, 13); p('#78352b', 1, 7, 14, 2);
      p('#e99a57', 0, 14, 16, 2);
    }
  }
  const geo = new THREE.BoxGeometry(width, width, width);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const top = geo.attributes.normal.getY(i) > 0;
    uv.setX(i, (uv.getX(i) + (top ? 1 : 0)) * .5);
  }
  const material = new THREE.MeshLambertMaterial({ map: texture(atlas) });
  const mesh = new THREE.InstancedMesh(geo, material, capacity);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1)); mesh.count = 0; scene.add(mesh);
  return mesh;
}

function update(mesh) {
  mesh.instanceMatrix.updateRange.count = mesh.count * 16;
  mesh.instanceMatrix.needsUpdate = mesh.count > 0;
  if (mesh.instanceColor) {
    mesh.instanceColor.updateRange.count = mesh.count * 3;
    mesh.instanceColor.needsUpdate = mesh.count > 0;
  }
}

function walls(scene, {G, C}) {
  const capacity = 9000;
  const batches = ['boards','beam','window','stone','moss'].map(type => block(scene, C, type, capacity));
  const [boards, beam, pane, stone, moss] = batches;
  const transform = new THREE.Matrix4(), color = new THREE.Color();
  return (columns, rising, px, pz) => {
    for (const mesh of batches) mesh.count = 0;
    for (const [k, col] of columns) {
      const h = col[2], type = col[1];
      if (!h || (type !== 1 && type !== 2)) continue;
      const i = k % G, j = Math.floor(k / G), cx = (i + .5) * C, cz = (j + .5) * C;
      const a = cx + cz - (px + pz), b = cx - cz - (px - pz);
      const visible = (a > .3 && a < 5.5 && Math.abs(b) < 2.6) ? 1 : h;
      const offset = ((rising.get(k) ?? 1) - 1) * h * C;
      const neighbor = v => columns.get(v)?.[1] === 1;
      const horizontal = neighbor(k - 1) || neighbor(k + 1);
      const corner = horizontal && (neighbor(k - G) || neighbor(k + G));
      const post = horizontal ? i : j;
      for (let l = 0; l < visible; l++) {
        let mesh;
        if (type === 2) mesh = l === h - 1 && (i * 3 + j) % 5 === 1 ? moss : stone;
        else if (corner || post % 5 === 0) mesh = beam;
        else mesh = post % 5 === 2 && l === 1 && h >= 3 ? pane : boards;
        if (mesh.count >= capacity) continue;
        transform.makeTranslation(cx, (l + .5) * C + offset, cz);
        mesh.setMatrixAt(mesh.count, transform);
        const shade = col[4 + l];
        mesh.setColorAt(mesh.count++, color.setRGB(shade, shade, shade));
      }
    }
    for (const mesh of batches) update(mesh);
  };
}

// 나무는 3D 칸에 뿌리를 둔 수직 그림이다. 충돌·조준 크기와 가림 높이는 기존 칸 기준을 따른다.
function grove(scene, {G, C}) {
  const atlas = canvas(256, 256), g = atlas.getContext('2d');
  for (let k = 0; k < 4; k++) {
    const x = k % 2 * 128 + 64, y = Math.floor(k / 2) * 128;
    g.fillStyle = '#6d422f'; g.fillRect(x - 6, y + 60, 12, 66);
    g.fillStyle = '#40652e'; g.beginPath(); g.arc(x, y + 54, 44, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8ba840'; g.beginPath(); g.arc(x - 12, y + 35, 27, 0, Math.PI * 2); g.fill();
  }
  const map = texture(atlas);
  picture(new URL('./art/land-trees.webp', import.meta.url), img => {
    g.clearRect(0, 0, 256, 256); g.drawImage(img, 0, 0); map.needsUpdate = true;
  });
  const batches = [0,1,2,3].map(k => {
    const geometry = new THREE.PlaneGeometry(1.93, 2.14).translate(0, 1.02, 0);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (k % 2 + uv.getX(i)) / 2, (1 - Math.floor(k / 2) + uv.getY(i)) / 2);
    const mat = new THREE.MeshBasicMaterial({ map, alphaTest: .45, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geometry, mat, 200);
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45, side: THREE.DoubleSide });
    mesh.castShadow = true; mesh.frustumCulled = false;
    mesh.setColorAt(0, new THREE.Color(1, 1, 1)); mesh.count = 0; scene.add(mesh);
    return mesh;
  });
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), tint = new THREE.Color();
  let wind = 0;
  return (list, dt, px, pz) => {
    wind += dt * 1.9;
    for (const mesh of batches) mesh.count = 0;
    for (const o of list) {
      const x = (o.k % G + .5) * C, z = (Math.floor(o.k / G) + .5) * C;
      const a = x + z - (px + pz), b = x - z - (px - pz);
      const target = (a > .3 && a < 5.5 && Math.abs(b) < 2.6) ? .3 : 1;
      o.cut += (target - o.cut) * .2;
      let wx = x;
      if (o.wob > 0 && dt > 0) {
        o.wob = Math.max(0, o.wob - dt);
        wx += (Math.random() - .5) * .3 * o.wob;
      }
      const mesh = batches[(o.k * 31 + Math.floor(o.k / G)) % 4];
      if (mesh.count >= mesh.instanceMatrix.count) continue;
      m.makeRotationY(Math.PI / 4); m.scale(v.set(o.s, o.s * o.cut, o.s)); m.setPosition(wx, 0, z);
      // 줄기의 밑동을 고정하고, 시간이 흐를 때만 나뭇잎을 기울인다.
      m.elements[4] = .022 * Math.sin(wind - x * .46 + z * .24) * o.cut;
      mesh.setMatrixAt(mesh.count, m); mesh.setColorAt(mesh.count++, tint.setHex(o.tint));
    }
    for (const mesh of batches) update(mesh);
  };
}

export function createLandscape(scene, settings) {
  return {
    paintGround: fields(scene, settings),
    drawWalls: walls(scene, settings),
    drawGrove: grove(scene, settings),
  };
}
