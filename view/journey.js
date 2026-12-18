// 초원 길의 한 주기는 (1200, 672). 말, 바람, 동물은 전투 시계와 독립적으로 움직인다.
export async function createJourney(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  let left = 0,
    top = 0,
    right = 0,
    bottom = 0,
    width = 0,
    height = 0;
  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    if (w === width && h === height) return false;
    width = w;
    height = h;
    const scale = min(1650 / h, (w > h ? 1820 : 1130) / w);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    left = Math.round(470 - canvas.width * 0.5);
    top = Math.round(850 - canvas.height * (w > h ? 0.445 : 0.48));
    right = left + canvas.width;
    bottom = top + canvas.height;
    ctx.setTransform(1, 0, 0, 1, -left, -top);
    return true;
  }
  const sprites = {};
  const names = 'meadow oak elm young birch cream honey squirrel blue finch sleep walk run cast'.split(' ');
  const load = async (name) => {
    const img = new Image();
    img.src = new URL('./art/' + name + '.webp', import.meta.url).href;
    await img.decode();
    sprites[name] = img;
  };
  const { sin, cos, PI, abs, floor, min, max } = Math,
    tau = 2 * PI;
  const clamp = (x) => max(0, min(1, x)),
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const road = (x) => 631 + x * 0.56;
  let seed = 173;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let t = 0,
    scroll = 0,
    exit = 0,
    phase = 0,
    awake = false,
    mode = 'walk',
    elapsed = 0,
    animals = [],
    puffs = [];
  const trees = [
    ['oak', 500, 272],
    ['birch', 794, 326],
    ['elm', -236, 733],
    ['young', 137, 946],
  ];
  const grasses = Array.from({ length: 1580 }, () => {
    const x = 1200 * rand(),
      y = road(x) + 2100 * rand() - 1000;
    if (
      abs(y - road(x)) < 80 ||
      trees.some(([key, l, h]) =>
        [x, x - 1200].some(
          (xx) =>
            xx > l &&
            xx < l + { oak: 355, birch: 153, elm: 479, young: 283 }[key] &&
            y - 0.56 * (x - xx) > h &&
            y - 0.56 * (x - xx) < h + { oak: 235, birch: 183, elm: 365, young: 180 }[key],
        ),
      )
    )
      return null;
    return [x, y, 6 + rand() * 12, rand() * tau, rand() > 0.45 ? '#feee8da6' : '#526a26a3'];
  }).filter(Boolean);
  const grassColors = new Set(grasses.map((g) => g[4]));
  function meadow() {
    const slide = scroll % 1200;
    const terrain = sprites.meadow;
    for (let n = floor((left - slide) / 1200); n <= floor((right - slide) / 1200); n++) {
      const l = Math.round(slide + 1200 * n),
        h = Math.round(0.56 * slide + 672 * n);
      ctx.drawImage(terrain, l, h - 700);
    }
    for (const [key, l, h] of trees) {
      const im = sprites[key],
        w = im.width,
        H = im.height;
      for (let k = -2; k <= 1; k++) {
        const x = l + slide + 1200 * k,
          y = h + 0.56 * slide + 672 * k;
        if (x + w < left || x > right || y > bottom || y + H < top) continue;
        const wave = t * 1.92 - l * 0.01 + h * 0.003,
          lean = sin(wave) * 5.1 + sin(wave * 1.61) * 2.4;
        ctx.save();
        ctx.translate(x, y + H);
        ctx.transform(1, 0, -lean / H, 1 + 0.004 * cos(wave), 0, 0);
        ctx.drawImage(im, 0, -H);
        ctx.restore();
      }
    }
    // 두 빛깔을 각각 한 번에 칠해 풀잎마다 그리기 명령이 쌓이지 않게 한다.
    for (const color of grassColors) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [l, h, len, p, c] of grasses) {
        if (c !== color) continue;
        for (let x = l + slide + 1200 * Math.ceil((left - 12 - l - slide) / 1200); x < right + 12; x += 1200) {
          const y = h + 0.56 * (x - l);
          if (y < top || y > bottom + 20) continue;
          const wind = t * 2.7 - l * 0.016 + h * 0.007,
            drift = sin(wind) * 0.37 + sin(wind * 1.71 + p) * 0.11;

          for (let j = -1; j <= 1; j++) {
            const left = x + j * 4,
              L = len * (1 - abs(j) * 0.25),
              u = L * (drift + 0.34 + j * 0.28);
            ctx.moveTo(left, y);
            ctx.lineTo(left + u * 0.35, y - L * 0.62);
            ctx.lineTo(left + u, y - L);
            ctx.lineTo(left + 2 + u * 0.38, y - L * 0.58);
            ctx.lineTo(left + 2, y);
          }
        }
      }
      ctx.fill();
    }
  }
  function ellipse(x, y, rx, ry, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fill();
  }
  function spawn() {
    animals = [];
    for (const [name, x, d, range] of [
      ['cream', 133, -120, 195],
      ['honey', 183, -147, 214],
      ['blue', -84, 117, 196],
      ['finch', -142, 130, 210],
      ['squirrel', 135, 535, 0],
      ['finch', -491, 94, 192],
      ['honey', -765, -124, 209],
      ['cream', -709, -117, 188],
      ['blue', -892, 128, 198],
    ])
      animals.push({ name, x, d, range, start: null });
  }
  function wing(color, flap, far) {
    const k = far ? 0.82 : 1;
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(far ? 4 : -2, far ? -3 : 0);
    ctx.rotate(0.15 + flap * 0.26);
    const tip = -flap * 32;
    ctx.beginPath();
    ctx.moveTo(5, 1);
    ctx.lineTo(1, tip * 0.57);
    ctx.lineTo(-15, tip);
    ctx.lineTo(-24, tip * 1.03);
    ctx.lineTo(-20, tip * 0.78);
    ctx.lineTo(-26, tip * 0.79);
    ctx.lineTo(-22, tip * 0.54);
    ctx.lineTo(-25, tip * 0.55);
    ctx.lineTo(-13, tip * 0.14);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#30233b';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff1be';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(-2, tip * 0.53);
    ctx.lineTo(-16, tip * 0.91);
    ctx.stroke();
    ctx.restore();
  }
  function wildlife() {
    for (const a of animals) {
      let x = a.x + scroll,
        y = road(x) + a.d;
      if (x > 1100) {
        a.x -= 1200;
        a.start = null;
        continue;
      }
      if (x < left - 85) continue;
      const name = a.name,
        im = sprites[name],
        w = im.width / 2,
        h = im.height / 2;
      const rabbit = name === 'cream' || name === 'honey',
        squirrel = name === 'squirrel';
      let dist = Math.hypot(x - 307 + exit, y - 799 + 0.56 * exit);
      if (a.start === null && (squirrel ? x > 345 : dist < a.range)) a.start = t;
      let u = a.start === null ? 0 : t - a.start;
      if (u > 3.7) continue;
      let lift = 0,
        flip = 1,
        sx = 1,
        sy = 1,
        angle = 0;
      const p = t * 3.9 + a.x * 0.2;
      if (rabbit || squirrel) {
        const step = squirrel ? 0.29 : 0.395,
          hop = max(0, u - 0.13) / step,
          n = floor(hop),
          f = hop - n;
        const air = sin(PI * f),
          move = n + f - 0.06 * sin(tau * f);
        if (squirrel) {
          x -= min(108, move * 48);
          y -= move * 40;
          angle = move > 2 ? -0.97 : 0;
          flip = -1;
        } else {
          x -= move * (name === 'cream' ? 53 : 39);
          y -= move * (name === 'cream' ? 49 : 62);
          angle = air * (0.23 - 0.5 * f);
        }
        lift = air * (squirrel ? 24 : 34);
        sx = 1 + 0.18 * air;
        sy = 1 - 0.12 * air + 0.022 * sin(p);
        if (u > 0 && u < 0.13) sy -= 0.16 * sin((PI * u) / 0.13);
        if (u > 2.2 && squirrel) continue;
      } else if (u > 0) {
        const blue = name === 'blue';
        flip = blue ? 1 : -1;
        x += (blue ? 118 : 77) * u;
        y += u * (blue ? 14 : 80);
        lift = 193 * u + 45 * u * u;
        angle = -0.36 + 0.07 * sin(u * 9);
      } else {
        angle = 0.19 * max(0, sin(p)) ** 5;
      }
      ctx.save();
      ctx.globalAlpha = 1 - smooth((u - (squirrel ? 1.25 : 2.6)) / (squirrel ? 0.45 : 0.7));
      if (lift < 260) ellipse(x + 5, y - 2, w * 0.49, 5, 'rgba(42,33,49,' + 0.38 * (1 - lift / 260) + ')');
      ctx.translate(x, y - lift);
      ctx.scale(flip * sx, sy);
      ctx.rotate(angle);
      const fly = !squirrel && !rabbit && u > 0;
      const flap = sin(u * 37 + a.d);
      if (fly) {
        ctx.translate(0, -h * 0.65);
        wing('#49425d', flap, true);
        ctx.translate(0, h * 0.65);
      }
      ctx.drawImage(im, -w / 2, -h, w, fly ? h * 0.84 : h);
      if (fly) {
        ctx.translate(0, -h * 0.65);
        wing(name === 'blue' ? '#5577ac' : '#ae724c', flap, false);
      }
      ctx.restore();
    }
  }
  function traveler() {
    for (const puff of puffs) {
      const u = (t - puff.born) / 0.72;
      const x = puff.x + scroll,
        y = puff.y + 0.56 * scroll - u * 33;
      ctx.save();
      ctx.globalAlpha = 0.83 * (1 - u);
      ellipse(x, y, 5 + 11 * u, 4 + 8 * u, '#dca575');
      ellipse(x - 2, y - 2, 4 + 9 * u, 3 + 7 * u, '#ffdc9f');
      ctx.restore();
    }
    if (exit > 670 - left) return;
    ctx.save();
    ctx.translate(-exit, -exit * 0.56);
    ctx.save();
    ctx.transform(1, 0.56, -0.65, 0.51, 310, 811);
    ctx.fillStyle = 'rgba(49,32,47,.47)';
    ctx.beginPath();
    ctx.ellipse(62, -22, 78, 32, 0, 0, tau);
    ctx.ellipse(205, -22, 90, 52, 0, 0, tau);
    ctx.fill();
    ctx.restore();
    const frame = floor(phase * 30) % 30;
    ctx.drawImage(
      mode === 'walk' || elapsed < 0.16 ? sprites.walk : sprites.run,
      (frame % 6) * 410,
      floor(frame / 6) * 335,
      410,
      335,
      255,
      670,
      410,
      335,
    );
    if (awake) {
      // 짐칸 가장자리까지 상체를 세운다. 발은 담요에 가려진 채로 둔다.
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites.cast, 13, 0, 51, 46, 515, 747 + 2 * sin(t * 6), 122, 111);
    } else if (mode === 'walk')
      for (let i = 0; i < 3; i++) {
        const s = 12 + i * 4,
          wave = t * 3 + i * 0.8;
        ctx.drawImage(sprites.sleep, 541 + 16 * i + sin(wave), 786 - 22 * i + 2 * sin(wave), s, s * 1.13);
      }
    ctx.restore();
  }
  function breeze() {
    for (let i = 0; i < 32; i++) {
      const x = ((i * 377 + scroll + 38 * t + 25 * sin(t + i)) % (canvas.width + 100)) + left - 50;
      const y = ((i * 907 + scroll * 0.56 + t * 20 + sin(i + t * 2) * 12) % (canvas.height + 110)) + top - 55;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + sin(i + t * 2) * 1.6);
      const v = cos(i * 9 + t * 3);
      ctx.scale(1, 0.27 + abs(v) * 0.73);
      ctx.fillStyle = v > 0 ? '#f9ed83' : '#abc33a';
      ctx.fillRect(-4, -1, 9, 3);
      ctx.fillRect(-2, -2, 5, 5);
      ctx.restore();
    }
  }
  function step(dt) {
    t += dt;
    const departing = mode === 'rush';
    if (departing) elapsed += dt;
    const ramp = smooth(elapsed / 0.85);
    const cameraSpeed = mode === 'away' ? 0 : 60 * (1 - smooth(elapsed / 0.7));
    scroll += dt * cameraSpeed;
    if (departing) {
      exit += dt * (60 + 389 * ramp - cameraSpeed);
      if (exit >= 715 - left) mode = 'away';
    }
    phase += dt * (1 + 1.98 * ramp);
    if (departing && exit < 610 - left && rand() < dt * 35) {
      const rear = rand() > 0.4;
      puffs.push({
        x: (rear ? 524 : 370) - exit - scroll + rand() * 19,
        y: (rear ? 961 : 856) - 0.56 * (exit + scroll) + rand() * 7,
        born: t,
      });
    }
    puffs = puffs.filter((p) => t - p.born < 0.72);
  }

  function draw() {
    meadow();
    wildlife();
    traveler();
    breeze();
  }
  await Promise.all(names.map(load));
  let pending = 0;
  return {
    get running() {
      return mode !== 'walk';
    },
    reset() {
      elapsed = scroll = exit = phase = t = pending = 0;
      puffs = [];
      mode = 'walk';
      awake = false;
      spawn();
      resize();
      draw();
    },
    depart() {
      mode = 'rush';
    },
    hit(x, y) {
      const r = canvas.getBoundingClientRect();
      const sx = left + ((x - r.left) * canvas.width) / r.width,
        sy = top + ((y - r.top) * canvas.height) / r.height;
      return sx >= 410 && sx <= 660 && sy >= 720 && sy <= 985;
    },
    update(dt, inGear) {
      if (mode === 'away') return true;
      pending += dt;
      if (resize() || pending >= 1 / 30 - 0.0005 || awake !== inGear) {
        awake = inGear;
        step(pending);
        pending = 0;
        draw();
      }
      return mode === 'away';
    },
  };
}
