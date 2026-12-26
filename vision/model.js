/* The cutaway: four floors (power, silicon, autonomy, cloud) fed by two independent supplies, A and B.
 * One WebGL canvas serves the whole page. It moves into whichever .stage slot is on screen, and each slot
 * asks for its own view: the exploded stack, a single floor, the closed stack, or the scroll-driven descent.
 * The page follows the machine: it arrives unpowered (.off), and its own signs go out (.out) when feed A is cut.
 * With .neon on the root the building is lit at night, one tube colour per floor.
 * Illustrative, not a site. */
{
  const T3 = window.THREE;
  const root = document.documentElement;
  const slots = [...document.querySelectorAll('.stage')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fr = () => document.documentElement.dataset.lang === 'fr';

  /* ---------- feed A: utility -> generator -> UPS. The load only ever sees the UPS output. ---------- */
  const feed = { mode: 'ok', t: 0, batt: 1 };
  const SAY = {
    ok: ['Both feeds live. Each can carry the full load.', 'Deux alimentations actives. Chacune peut porter toute la charge.'],
    lost: ['Utility A lost. UPS A carries the load.', 'Réseau A perdu. L’ASI A porte la charge.'],
    crank: ['Generator A is starting. The load has not noticed.', 'La génératrice A démarre. La charge n’a rien vu.'],
    gen: ['Generator A is on. The load never dropped.', 'Génératrice A en service. La charge n’est jamais tombée.'],
  };
  const btn = document.getElementById('cutA'), say = document.getElementById('feedSay'), chip = document.getElementById('onBatt');
  function speak() {
    say.textContent = SAY[feed.mode][+fr()];
    btn.textContent = feed.mode === 'ok' ? (fr() ? 'Couper le réseau A' : 'Cut utility A') : (fr() ? 'Rétablir le réseau A' : 'Restore utility A');
    btn.setAttribute('aria-pressed', String(feed.mode !== 'ok'));
    root.classList.toggle('out', feed.mode === 'lost' || feed.mode === 'crank');
    chip.hidden = feed.mode === 'ok'; charge = -1; gauge();
  }
  let charge = -1;
  function gauge() {                                                       // the page's own battery readout, in the navigation bar
    const pct = Math.round(feed.batt * 100);
    if (chip.hidden || pct === charge) return;
    charge = pct;
    chip.textContent = feed.mode === 'gen' ? (fr() ? 'Sur génératrice' : 'On generator') : `${fr() ? 'Batterie' : 'Battery'} ${pct}%`;
    chip.setAttribute('aria-label', fr() ? 'Rétablir le réseau A' : 'Restore utility A');
  }
  const setFeed = (m) => { feed.mode = m; feed.t = 0; speak(); };
  btn.addEventListener('click', () => { setFeed(feed.mode === 'ok' ? 'lost' : 'ok'); wake(); });
  chip.addEventListener('click', () => { setFeed('ok'); wake(); });
  document.addEventListener('langchange', speak);
  let wake = () => {};
  speak();

  let renderer = null;
  try { if (T3) renderer = new T3.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { renderer = null; }
  if (!renderer) { root.classList.add('no3d'); root.classList.remove('off'); }
  else start();

  function start() {
    const W = '#f6f7ff', L = '#ccd3ff', M = '#8f9cff', U = '#3f4dff', K = '#10143c';
    const night = root.classList.contains('neon'), O = night ? '#ff7a1a' : '#ff5a2c', TUBE = ['#ff7a1a', '#ffd84a', '#35f2a0', '#3cc4ff'];
    const scene = new T3.Scene(), cam = new T3.OrthographicCamera(-1, 1, 1, -1, 1, 120);
    const cv = renderer.domElement;
    cv.setAttribute('aria-hidden', 'true');
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T3.PCFSoftShadowMap;
    const sky = new T3.HemisphereLight('#c3ccff', '#5a68ff', 1.85); scene.add(sky);
    const sun = new T3.DirectionalLight('#ffffff', 2.3);
    if (night) { sky.color.set('#a9b6d6'); sky.groundColor.set('#1a2350'); sky.intensity = 0.7; sun.color.set('#dfe6f5'); sun.intensity = 0.75; }
    sun.position.set(-5, 26, 13); sun.target.position.set(0, 6, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -15, near: 1, far: 60 });
    scene.add(sun, sun.target);

    /* ---------- chamfered boxes, merged into one mesh per floor ---------- */
    const clay = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
    const hot = new T3.MeshBasicMaterial({ color: O });
    const plain = (c) => new T3.MeshStandardMaterial({ color: c, roughness: 0.6 });
    const tint = {};
    const rgb = (c) => (tint[c] = tint[c] || new T3.Color(c));
    function box(buf, x, y, z, w, h, d, c = W, b = 0.04) {           // y is the underside
      const half = [w / 2, h / 2, d / 2], at = [x, y + h / 2, z], col = rgb(c);
      b = Math.min(b, w / 3, h / 3, d / 3);
      const V = (s, ax) => s.map((k, i) => k * (half[i] - (i === ax ? 0 : b)));
      const tri = (p, q, r) => {
        const e = q.map((v, i) => v - p[i]), f = r.map((v, i) => v - p[i]);
        let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        if (n[0] * (p[0] + q[0] + r[0]) + n[1] * (p[1] + q[1] + r[1]) + n[2] * (p[2] + q[2] + r[2]) < 0) { [q, r] = [r, q]; n = n.map((v) => -v); }
        const len = Math.hypot(...n) || 1;
        for (const v of [p, q, r]) { buf.p.push(v[0] + at[0], v[1] + at[1], v[2] + at[2]); buf.n.push(n[0] / len, n[1] / len, n[2] / len); buf.c.push(col.r, col.g, col.b); }
      };
      const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
      for (let a = 0; a < 3; a++) {
        const i = (a + 1) % 3, j = (a + 2) % 3;
        const S = (sa, si, sj) => { const s = []; s[a] = sa; s[i] = si; s[j] = sj; return s; };
        for (const s of [1, -1]) quad(V(S(s, 1, 1), a), V(S(s, 1, -1), a), V(S(s, -1, -1), a), V(S(s, -1, 1), a));
        for (const si of [1, -1]) for (const sj of [1, -1]) quad(V(S(1, si, sj), i), V(S(-1, si, sj), i), V(S(-1, si, sj), j), V(S(1, si, sj), j));
      }
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const s = [sx, sy, sz]; tri(V(s, 0), V(s, 1), V(s, 2)); }
    }
    const shade = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
    const floors = [0, 1, 2, 3].map(() => { const g = new T3.Group(); g.buf = { p: [], n: [], c: [] }; scene.add(g); return g; });
    const add = (g, geo, mat, x, y, z) => { const m = shade(new T3.Mesh(geo, mat)); m.position.set(x, y, z); g.add(m); return m; };
    const unit = new T3.BoxGeometry(1, 1, 1);
    const S = 9.6;
    for (const g of floors) { box(g.buf, 0, -0.42, 0, S, 0.42, S, W, 0.09); box(g.buf, 0, -0.58, 0, S - 0.5, 0.18, S - 0.5, M, 0.03); }

    /* ---------- floor 0: a 2N power room, mirrored about the front corner ---------- */
    const P = floors[0];
    const lamps = { A: {}, B: {} };
    const map = { A: (u, v) => [u, 3.45 - v], B: (u, v) => [3.45 - v, u] };
    for (const s of ['A', 'B']) {
      const put = (u, y, v, w, h, d, c, b) => { const [x, z] = map[s](u, v); s === 'A' ? box(P.buf, x, y, z, w, h, d, c, b) : box(P.buf, x, y, z, d, h, w, c, b); };
      const lamp = (u, y, v, w, h, c = O) => { const [x, z] = map[s](u, v); const m = add(P, unit, new T3.MeshBasicMaterial({ color: c }), x, y, z); m.castShadow = false; m.scale.set(s === 'A' ? w : 0.05, h, s === 'A' ? 0.05 : w); return m; };
      put(-3.85, 0, 0, 1.15, 0.14, 1.25, M);                               // transformer
      put(-3.85, 0.14, 0, 0.9, 0.95, 0.8, L);
      for (let i = 0; i < 6; i++) put(-4.2 + i * 0.14, 0.24, -0.52, 0.06, 0.72, 0.22, W, 0.01);
      for (let i = 0; i < 3; i++) { put(-4.12 + i * 0.27, 1.09, 0, 0.1, 0.3, 0.1, W, 0.03); put(-4.12 + i * 0.27, 1.39, 0, 0.16, 0.07, 0.16, K, 0.02); }
      put(-2.3, 0, 0, 1.6, 0.12, 1.05, K);                                // generator set
      put(-2.3, 0.12, 0, 1.5, 0.82, 0.92, W);
      for (let i = 0; i < 6; i++) put(-2.88 + i * 0.13, 0.28, -0.47, 0.06, 0.5, 0.03, U, 0.005);
      put(-1.85, 0.94, 0.12, 0.2, 0.5, 0.2, M); put(-2.7, 0.94, 0, 0.5, 0.1, 0.55, L);
      lamps[s].gen = lamp(-1.8, 0.62, -0.49, 0.26, 0.12);
      for (let i = 0; i < 4; i++) {                                        // switchgear
        const u = -1.02 + i * 0.58;
        put(u, 0, 0, 0.55, 1.5, 0.85, W, 0.025);
        put(u, 0.95, -0.43, 0.38, 0.36, 0.03, K, 0.01); put(u, 0.18, -0.43, 0.42, 0.62, 0.025, L, 0.01);
        put(u + 0.13, 0.45, -0.455, 0.035, 0.16, 0.03, K, 0.005);
        lamp(u, 1.41, -0.44, 0.1, 0.05);
      }
      put(1.62, 0, 0, 0.98, 1.5, 0.85, L, 0.025);                          // UPS and its battery gauge
      put(1.62, 0.3, -0.43, 0.74, 0.9, 0.03, K, 0.01);
      lamps[s].cells = [0, 1, 2, 3, 4].map((i) => lamp(1.62, 0.42 + i * 0.16, -0.46, 0.56, 0.1));
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {              // the load: racks
      const x = -3.7 + i * 0.86, z = -3.8 + r * 1.75;
      box(P.buf, x, 0, z, 0.78, 1.55, 0.9, K, 0.025);
      for (let k = 0; k < 5; k++) box(P.buf, x - 0.05, 0.25 + k * 0.24, z + 0.455, 0.5, 0.07, 0.02, k % 2 ? M : U, 0.005);
    }

    /* ---------- floor 1: a processor, its floorplan and the five pipeline stages ---------- */
    const C = floors[1];
    box(C.buf, -0.6, 0, -0.6, 6.4, 0.3, 6.4, K, 0.05);
    for (let i = 0; i < 17; i++) { const o = -3.44 + i * 0.355; for (const e of [-1, 1]) { box(C.buf, o, 0, -0.6 + e * 3.42, 0.15, 0.14, 0.5, M, 0.02); box(C.buf, -0.6 + e * 3.42, 0, o, 0.5, 0.14, 0.15, M, 0.02); } }
    box(C.buf, -0.6, 0.3, -0.6, 5.1, 0.14, 5.1, M, 0.03);
    const plan = [[-2.35, -2.35, 1.3, 1.3], [-0.95, -2.35, 1.3, 1.3], [0.85, -2.6, 2, 0.8], [0.85, -1.75, 2, 0.75], [-2.35, -0.75, 1.3, 1.7], [-0.6, -0.75, 2, 1.7], [1.2, -0.75, 1.35, 1.7]];
    plan.forEach(([x, z, w, d], i) => {
      box(C.buf, x, 0.44, z, w, 0.16 + (i % 3) * 0.08, d, [W, L, W, L, U, W, L][i], 0.03);
      if (i % 2) for (let k = 0; k < 4; k++) box(C.buf, x - w * 0.36 + k * w * 0.24, 0.6 + (i % 3) * 0.08, z, w * 0.13, 0.05, d * 0.78, M, 0.01);
    });
    const pipe = [0, 1, 2, 3, 4].map((i) => { const m = add(C, unit, plain(W), -2.55 + i * 0.97, 0.62, 1.05); m.scale.set(0.84, 0.36, 1.35); return m; });
    for (let i = 0; i < 9; i++) { box(C.buf, -3.6 + i * 0.62, 0, 3.75, 0.3, 0.2, 0.5, i % 3 ? L : K, 0.03); box(C.buf, 3.75, 0, -3.6 + i * 0.62, 0.5, 0.2, 0.3, i % 3 ? L : K, 0.03); }
    for (let i = 0; i < 6; i++) { box(C.buf, -2.6 + i * 0.75, 0, 3.15, 0.045, 0.03, 0.8, U, 0.005); box(C.buf, 3.15, 0, -2.6 + i * 0.75, 0.8, 0.03, 0.045, U, 0.005); }

    /* ---------- floor 2: a robot localising itself, and an arm ---------- */
    const R = floors[2];
    const walls = [[-0.2, -4.3, 8.4, 0.3], [-4.3, -0.2, 0.3, 8.4], [-1.7, -1.4, 0.3, 2.6], [1.6, -2.7, 1.5, 0.9], [-2.6, 1.6, 1.2, 0.8], [3.7, 0.2, 0.7, 1.2]];
    walls.forEach(([x, z, w, d], i) => box(R.buf, x, 0, z, w, i < 3 ? 1.15 : 0.8, d, i < 3 ? L : i % 2 ? U : M, 0.05));
    const bot = new T3.Group(); R.add(bot);
    const cyl = (r, h, n = 40) => new T3.CylinderGeometry(r, r, h, n);
    add(bot, cyl(0.46, 0.26), plain(W), 0, 0.26, 0); add(bot, cyl(0.47, 0.06), plain(K), 0, 0.12, 0);
    add(bot, cyl(0.19, 0.2), plain(K), 0, 0.5, 0); add(bot, cyl(0.2, 0.05), hot, 0, 0.62, 0);
    const beams = new T3.BufferGeometry(), NB = 61;
    beams.setAttribute('position', new T3.BufferAttribute(new Float32Array(NB * 6), 3));
    const beamMesh = new T3.LineSegments(beams, new T3.LineBasicMaterial({ color: night ? TUBE[2] : O, transparent: true, opacity: 0.55 }));
    beamMesh.frustumCulled = false; R.add(beamMesh);
    const NP = 170, parts = new T3.InstancedMesh(new T3.SphereGeometry(0.05, 8, 6), plain(U), NP);
    const seed = Array.from({ length: NP }, () => { const r = Math.sqrt(-2 * Math.log(Math.random() + 1e-6)), a = Math.random() * 6.283; return [r * Math.cos(a), r * Math.sin(a), Math.random() * 6.28]; });
    parts.frustumCulled = false; R.add(parts);
    const route = (t) => { const a = t * 0.32; return [0.95 + 1.75 * Math.cos(a), 0.75 + 1.45 * Math.sin(a) + 0.25 * Math.sin(2 * a)]; };
    function ray(x, z, dx, dz) {
      let best = 9;
      for (const [cx, cz, w, d] of walls) {
        const ax = (cx - w / 2 - x) / dx, bx = (cx + w / 2 - x) / dx, az = (cz - d / 2 - z) / dz, bz = (cz + d / 2 - z) / dz;
        const n = Math.max(Math.min(ax, bx), Math.min(az, bz)), f = Math.min(Math.max(ax, bx), Math.max(az, bz));
        if (n > 0 && n <= f && n < best) best = n;
      }
      for (const [k, dk] of [[x, dx], [z, dz]]) best = Math.min(best, ((dk > 0 ? 4.7 : -4.7) - k) / dk);
      return best;
    }
    const arm = new T3.Group(); arm.position.set(-2.4, 0, 3.4); R.add(arm);
    add(arm, cyl(0.5, 0.2), plain(K), 0, 0.1, 0); add(arm, cyl(0.34, 0.3), plain(W), 0, 0.35, 0);
    const j1 = new T3.Group(), j2 = new T3.Group(), j3 = new T3.Group();
    j1.position.y = 0.6; j2.position.y = 1.25; j3.position.y = 1.05; arm.add(j1); j1.add(j2); j2.add(j3);
    const knuckle = (g, r) => { const m = add(g, cyl(r, 0.42), plain(U), 0, 0, 0); m.rotation.x = Math.PI / 2; };
    const limb = (g, w, h) => { const m = add(g, unit, plain(W), 0, h / 2, 0); m.scale.set(w, h, w); };
    knuckle(j1, 0.24); limb(j1, 0.24, 1.25); knuckle(j2, 0.2); limb(j2, 0.19, 1.05); knuckle(j3, 0.14);
    for (const e of [-0.1, 0.1]) { const m = add(j3, unit, plain(K), e, 0.22, 0); m.scale.set(0.05, 0.36, 0.14); }

    /* ---------- floor 3: a field of cloud nodes; a write lights one cell at a time ---------- */
    const N = floors[3], G = 11, nodes = new T3.InstancedMesh(unit, new T3.MeshStandardMaterial({ roughness: 0.6 }), G * G);
    shade(nodes); nodes.frustumCulled = false; N.add(nodes);
    const heat = new Float32Array(G * G), cW = rgb(W), cL = rgb(L), cU = rgb(U), cO = rgb(night ? TUBE[3] : O), cP = rgb(night ? TUBE[1] : O);
    const tmp = new T3.Object3D(), mix = new T3.Color();

    const CAST = ['#ffb458', '#ffeeb0', '#c8ffe4', '#d4ecff'];                    // each floor's surfaces take on its tube, so warm light stays warm
    for (const g of floors) {
      const geo = new T3.BufferGeometry();
      geo.setAttribute('position', new T3.Float32BufferAttribute(g.buf.p, 3));
      geo.setAttribute('normal', new T3.Float32BufferAttribute(g.buf.n, 3));
      geo.setAttribute('color', new T3.Float32BufferAttribute(g.buf.c, 3));
      const own = clay.clone(); if (night) own.color.set(CAST[floors.indexOf(g)]);
      g.add(shade(new T3.Mesh(geo, own))); delete g.buf;
      const lit = new Set();
      g.traverse((o) => { if (o.material && o.material.isMeshStandardMaterial) lit.add(o.material); });
      g.lit = [...lit].map((mat) => [mat, mat.color.clone()]);
    }
    /* neon: a tube round each slab, its halo on the air and its light on the floor. No post-processing. */
    const tubes = [];
    if (night) {
      const c = document.createElement('canvas'), g2 = c.getContext('2d'), N2 = 512, at = N2 * 0.17;
      c.width = c.height = N2; g2.strokeStyle = '#fff'; g2.shadowColor = '#fff';
      for (const [blur, a] of [[70, 0.55], [30, 0.6], [10, 0.7]]) { g2.shadowBlur = blur; g2.globalAlpha = a; g2.lineWidth = 3; g2.strokeRect(at, at, N2 - 2 * at, N2 - 2 * at); }
      const tex = new T3.CanvasTexture(c), wide = S / 0.66;
      floors.forEach((g, i) => {
        const tube = new T3.MeshBasicMaterial({ color: TUBE[i] }), core = new T3.Color(TUBE[i]).lerp(new T3.Color(i < 2 ? '#fff0b0' : '#ffffff'), 0.3);
        const halo = new T3.MeshBasicMaterial({ map: tex, color: TUBE[i], transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
        for (const e of [-1, 1]) for (const ax of [0, 1]) { const m = new T3.Mesh(unit, tube); m.scale.set(ax ? 0.13 : S + 0.2, 0.13, ax ? S + 0.2 : 0.13); m.position.set(ax ? e * (S / 2 + 0.04) : 0, -0.2, ax ? 0 : e * (S / 2 + 0.04)); g.add(m); }
        const air = new T3.Mesh(new T3.PlaneGeometry(wide, wide), halo); air.rotation.x = -Math.PI / 2; air.position.y = 0.03; g.add(air);
        const glow = new T3.PointLight(TUBE[i], 1, 13, 1); glow.position.set(3.2, 3, 3.2); g.add(glow);
        const back = new T3.PointLight(TUBE[i], 1, 11, 1); back.position.set(-4.2, 1.6, -4.2); g.add(back);
        tubes.push({ tube, halo, core, glow, back });
      });
    }
    const dim = [1, 1, 1, 1], want = [1, 1, 1, 1], dark = new T3.Color('#1c2468');
    let asked = [true, true, true, true];
    window.Machine = { light: (on) => { asked = on; wake(); } };

    /* the request that falls through the building during the descent */
    const askMat = new T3.MeshBasicMaterial({ color: '#ffffff' });
    const ask = new T3.Mesh(new T3.SphereGeometry(0.24, 24, 16), askMat), beam = new T3.Mesh(cyl(0.045, 1, 8), askMat);
    const halo = new T3.Mesh(new T3.RingGeometry(0.9, 1, 64), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: T3.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; scene.add(ask, beam, halo);

    /* ---------- conductors: three switched floor runs per side, then a riser through every floor ---------- */
    const wires = [], up = new T3.Vector3(0, 1, 0), v0 = new T3.Vector3(), v1 = new T3.Vector3();
    const dead = new T3.MeshBasicMaterial({ color: M });
    for (const s of ['A', 'B']) {
      const at = (u, v) => { const [x, z] = map[s](u, v); return [x, 0.05, z]; };
      const run = (a, b, role) => { const m = new T3.Mesh(cyl(0.055, 1, 8), hot); scene.add(m); wires.push({ m, a, b, role, s }); };
      run(at(-4.4, -0.98), at(-2.3, -0.98), 'util'); run(at(-2.3, -0.98), at(1.62, -0.98), 'bus');
      run(at(1.62, -0.98), at(3.1, -0.98), 'load'); run(at(3.1, -0.98), at(3.1, -0.98), 'riser');
    }
    const pulses = new T3.InstancedMesh(new T3.SphereGeometry(0.13, 12, 8), new T3.MeshBasicMaterial({ color: '#ffffff' }), 110);
    pulses.frustumCulled = false; scene.add(pulses);

    /* ---------- views ---------- */
    const VIEWS = {
      stack: { only: -1, gap: 4.15, yaw: 45, el: 23, h: 19.8, w: 18.6, y: 5.95, x: 0 },
      closed: { only: -1, gap: 3.1, yaw: 45, el: 25, h: 17.2, w: 16, y: 4.9 },
      ride: { only: -1, gap: 4.15 },
    };
    VIEWS.match = { ...VIEWS.stack };
    /* stops of the descent: whole building, each floor from cloud to power, whole building again. Height = f * gap + y */
    const STOPS = [
      { gap: 4.15, yaw: 45, el: 23, h: 19.8, w: 15.4, f: 1.5, y: 0.3 },
      { gap: 13, yaw: 58, el: 34, h: 10.2, w: 14.4, f: 3, y: 0.4 }, { gap: 13, yaw: 34, el: 36, h: 10.2, w: 14.4, f: 2, y: 0.4 },
      { gap: 13, yaw: 54, el: 36, h: 10.2, w: 14.4, f: 1, y: 0.4 }, { gap: 13, yaw: 45, el: 33, h: 11.6, w: 14.8, f: 0, y: 0.1 },
      { gap: 3.1, yaw: 45, el: 25, h: 18.4, w: 15.4, f: 1.5, y: 0.25 },
    ];
    const now6 = { ...STOPS[0] }, steps = document.querySelector('.steps');
    let ridden = 0, askedFor = 0;
    [0, 1, 2, 3].forEach((i) => { VIEWS['f' + i] = { only: i, gap: 0, yaw: [45, 36, 40, 45][i], el: 33, h: 9.4, w: 14.6, y: 0.45 }; });
    const tagsOf = new Map(slots.map((s) => [s, [...s.querySelectorAll('.floor-tag')]]));
    let boot = still || !root.classList.contains('off') ? 1 : 0, arrive = 1, turn = 0, grab = null;
    let slot = null, view = VIEWS.stack, gap = 1.7, W0 = 0, H0 = 0, px = 0, py = 0, sx = 0, sy = 0, clock = 6, last = 0, raf = 0, seen = 0;

    function size() {
      if (!slot) return;
      W0 = slot.clientWidth; H0 = slot.clientHeight;
      if (!W0 || !H0) return;
      renderer.setSize(W0, H0, false);
      if (view === VIEWS.stack || view === VIEWS.match) {                                          // leave a fixed margin on the right for the floor labels
        const room = W0 < 520 ? 104 : 128;
        view.w = 14.8 / (1 - room / W0);
      }
      if (view === VIEWS.ride) return;
      const k = Math.max(view.h / H0, view.w / W0);
      if (view === VIEWS.stack || view === VIEWS.match) view.x = Math.min((W0 * k - 14.4) / 2, (W0 < 520 ? 52 : 64) * k);
      cam.right = (W0 * k) / 2 + (view.x || 0); cam.left = -(W0 * k) / 2 + (view.x || 0); cam.top = (H0 * k) / 2; cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
    }
    function sweep(v) {                                                    // frame a descent stop: model right of the text, or above it on phones
      const wide = W0 > 900, k = wide ? Math.max(v.h / H0, v.w / (W0 * 0.56)) : Math.max(v.h / (H0 * 0.54), (v.w + 1.6) / W0);
      const x = wide ? -0.21 * W0 * k : 0, y = wide ? 0 : -0.22 * H0 * k;
      cam.right = (W0 * k) / 2 + x; cam.left = -(W0 * k) / 2 + x; cam.top = (H0 * k) / 2 + y; cam.bottom = -(H0 * k) / 2 + y;
      cam.updateProjectionMatrix();
    }
    const box2 = new ResizeObserver(() => { size(); wake(); });
    function enter(s) {
      if (s === slot) return;
      if (slot) box2.unobserve(slot);
      slot = s; view = VIEWS[s.dataset.view]; s.prepend(cv); box2.observe(s);
      floors.forEach((g, i) => { g.visible = view.only < 0 || view.only === i; });
      if (view.only >= 0 || still || seen++) gap = view.gap;
      if (view !== VIEWS.stack) { boot = 1; root.classList.remove('off'); }
      arrive = view.only >= 0 && !still ? 0 : 1; turn = 0; grab = null; ridden = -1;
      if (view.only >= 0 && !still) dim[view.only] = 0.1;
      size(); wake();
    }
    const share = new Map();
    const eye = new IntersectionObserver((es) => {
      es.forEach((e) => share.set(e.target, e.intersectionRect.height));
      const best = [...share].sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] > 0) enter(best[0]);
      else { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    slots.forEach((s) => eye.observe(s));
    setTimeout(() => { if (!slot) root.classList.remove('off'); }, 900);       // the model is below the fold: do not hold the page dark
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });

    /* turn the model by dragging; it eases home when released */
    slots.forEach((s) => {
      s.addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button')) { grab = { x: e.clientX, from: turn }; s.setPointerCapture(e.pointerId); wake(); } });
      s.addEventListener('pointermove', (e) => { if (grab) { turn = grab.from - (e.clientX - grab.x) * 0.45; wake(); } });
      for (const ev of ['pointerup', 'pointercancel']) s.addEventListener(ev, () => { grab = null; });
    });
    addEventListener('scroll', () => { if (view === VIEWS.ride) wake(); }, { passive: true });

    function frame(now) {
      raf = 0;
      if (!slot) return;                                                    // nothing on screen yet; enter() wakes the loop
      const real = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
      const dt = still ? 0 : real; clock += dt;

      feed.t += real;
      if (feed.mode === 'lost' && feed.t > 2.4) setFeed('crank');
      else if (feed.mode === 'crank' && feed.t > 2.6) setFeed('gen');
      const onBatt = feed.mode === 'lost' || feed.mode === 'crank';
      gauge();
      if (boot < 1) { boot = Math.min(1, boot + real / 2.6); if (boot > 0.3) root.classList.remove('off'); }
      arrive = Math.min(1, arrive + real / 1.3);
      if (!grab) turn += (0 - turn) * Math.min(1, real * 1.6);
      feed.batt = Math.max(0.2, Math.min(1, feed.batt + real * (onBatt ? -0.12 : 0.16)));

      const ride = view === VIEWS.ride;
      if (ride) {
        const r = steps.getBoundingClientRect(), one = r.height / STOPS.length;
        askedFor = Math.max(0, Math.min(STOPS.length - 1, (innerHeight * 0.55 - r.top) / one - 0.5));
        ridden = still ? Math.round(askedFor) : ridden < 0 ? askedFor : ridden + (askedFor - ridden) * Math.min(1, real * 6);
        const i = Math.min(STOPS.length - 2, Math.floor(ridden)), q = Math.max(0, Math.min(1, (ridden - i - 0.22) / 0.56)), e = q * q * (3 - 2 * q);
        for (const key in now6) now6[key] = STOPS[i][key] + (STOPS[i + 1][key] - STOPS[i][key]) * e;
        now6.at = i + e; gap = now6.gap; sweep(now6);
      } else gap += (view.gap - gap) * Math.min(1, real * 3.2);
      const drop = (i) => { const q = Math.max(0, Math.min(1, boot * 1.9 - i * 0.24)); return (1 - q) ** 3 * i * 1.5; };
      floors.forEach((g, i) => { g.position.y = view.only < 0 ? i * gap + drop(i) : 0; });
      for (let i = 0; i < 4; i++) {
        want[i] = view === VIEWS.match ? (asked[i] ? 1 : 0.1) : ride ? (now6.at < 0.5 || now6.at > 3.5 - i ? 1 : 0.16) : boot * 5 > i + 1 ? 1 : 0.06;
        dim[i] += (want[i] - dim[i]) * Math.min(1, real * 5);
        if (still && Math.abs(want[i] - dim[i]) < 0.02) dim[i] = want[i];
        if (tubes[i]) { const t = tubes[i], q = dim[i]; t.tube.color.copy(dark).lerp(t.core, q); t.halo.opacity = q; t.glow.intensity = 5 * q; t.back.intensity = 4.5 * q; }
        for (const [mat, c] of floors[i].lit) mat.color.copy(dark).lerp(c, dim[i]);
      }
      sx += (px - sx) * Math.min(1, real * 4); sy += (py - sy) * Math.min(1, real * 4);
      const swing = 62 * (1 - arrive) ** 3 + 38 * (1 - boot) ** 3;
      const yaw = ((ride ? now6.yaw : view.yaw) + turn - swing + sx * (ride ? 8 : 16) + (still ? 0 : Math.sin(clock * 0.22) * 3)) * Math.PI / 180, el = ((ride ? now6.el : view.el) + sy * 6) * Math.PI / 180;
      const ty = ride ? now6.f * gap + now6.y : view.only < 0 ? view.y * (gap / view.gap) + (1 - gap / view.gap) * 1.2 : view.y;
      cam.position.set(Math.sin(yaw) * Math.cos(el) * 50, ty + Math.sin(el) * 50, Math.cos(yaw) * Math.cos(el) * 50);
      cam.lookAt(0, ty, 0);
      const zoomed = ride ? Math.max(0, Math.min(1, (gap - 6) / 5)) : 0;       // close up, floors overhead stop casting shadows
      sun.position.y = ty + 20; sun.target.position.y = ty; sun.shadow.camera.near = 1 + zoomed * 18.6; sun.shadow.camera.updateProjectionMatrix();

      ask.visible = beam.visible = halo.visible = ride && now6.at > 0.02 && now6.at < 4.98;
      if (ask.visible) {
        const p = now6.at, floor = 4 - p, top = 3 * gap + 9;
        const y = p < 1 ? 3 * gap + 0.35 + (1 - p) * 8 : p > 4 ? 0.35 : floor * gap + 0.35;
        ask.position.set(-5.25, y, 5.25); beam.position.set(-5.25, (y + top) / 2, 5.25); beam.scale.set(1, top - y, 1);
        const beat = still ? 0.4 : (clock * 0.7) % 1;
        halo.position.set(-5.25, y, 5.25); halo.scale.setScalar(0.3 + beat * 0.75); halo.material.opacity = 1 - beat;
      }

      /* power */
      const live = { util: feed.mode === 'ok', bus: feed.mode === 'ok' || feed.mode === 'gen', load: true, riser: true };
      for (const s of ['A', 'B']) {
        const run = s === 'A' && (feed.mode === 'gen' || (feed.mode === 'crank' && Math.sin(now / 90) > 0));
        lamps[s].gen.material.color.set(run ? O : M);
        lamps[s].cells.forEach((c, i) => { c.material.color.set(s === 'B' || i < Math.ceil(feed.batt * 5) ? O : '#2a3070'); });
      }
      const showP = view.only <= 0;
      let np = 0;
      for (const w of wires) {
        w.m.visible = showP || w.role === 'riser';
        const on = w.s === 'B' || live[w.role];
        w.m.material = on ? hot : dead;
        v0.set(...w.a); v1.set(...w.b);
        if (w.role === 'riser') { v0.y = view.only > 0 ? -1.3 : 0.05; v1.y = view.only < 0 ? 0.1 + (gap * 3 + 1.4) * Math.min(1, boot * 1.35) : 2.3; }
        const len = v0.distanceTo(v1);
        w.m.position.copy(v0).add(v1).multiplyScalar(0.5); w.m.scale.set(1, len, 1);
        w.m.quaternion.setFromUnitVectors(up, v1.clone().sub(v0).normalize());
        if (on && w.m.visible) for (let d = (clock * 2.1) % 1.5; d < len && np < 110; d += 1.5) {
          tmp.position.copy(v0).lerp(v1, d / len); tmp.scale.setScalar(1); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); pulses.setMatrixAt(np++, tmp.matrix);
        }
      }
      pulses.count = np; pulses.instanceMatrix.needsUpdate = true;

      /* silicon */
      const stage = (clock * 2.2) % 5;
      pipe.forEach((m, i) => { const k = Math.max(0, 1 - Math.abs(((stage - i - 0.5 + 7.5) % 5) - 2.5) * 1.1); m.material.color.copy(mix.copy(cW).lerp(cP, k)).lerp(dark, 1 - dim[1]); m.position.y = 0.62 + k * 0.1; });

      /* autonomy */
      if (R.visible) {
        const [x, z] = route(clock), [x2, z2] = route(clock + 0.1), th = Math.atan2(z2 - z, x2 - x);
        bot.position.set(x, 0, z);
        const a = beams.attributes.position.array;
        for (let i = 0; i < NB; i++) {
          const q = th - Math.PI / 2 + (i / (NB - 1)) * Math.PI + 1e-4, dx = Math.cos(q), dz = Math.sin(q), r = ray(x, z, dx, dz);
          a.set([x, 0.5, z, x + dx * r, 0.5, z + dz * r], i * 6);
        }
        beams.attributes.position.needsUpdate = true;
        const spread = 0.42 + 0.5 * Math.pow(Math.max(0, Math.sin(clock * 0.5)), 6);
        seed.forEach(([gx, gz, f], i) => {
          tmp.position.set(Math.max(-4, Math.min(4.6, x + gx * spread + Math.sin(clock + f) * 0.06)), 0.06, Math.max(-4, Math.min(4.6, z + gz * spread + Math.cos(clock + f) * 0.06)));
          tmp.scale.setScalar(1); tmp.updateMatrix(); parts.setMatrixAt(i, tmp.matrix);
        });
        parts.instanceMatrix.needsUpdate = true;
        arm.rotation.y = 0.5 + Math.sin(clock * 0.5) * 0.7; j1.rotation.z = 0.35 + Math.sin(clock * 0.8) * 0.2; j2.rotation.z = -1.25 + Math.sin(clock * 0.8 + 1) * 0.35; j3.rotation.z = -0.7 + Math.sin(clock * 1.1) * 0.3;
      }

      /* cloud */
      if (N.visible) {
        if (Math.random() < dt * 9) heat[(Math.random() * G * G) | 0] = 1;
        for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
          const k = i * G + j; heat[k] = Math.max(0, heat[k] - dt * 0.9);
          const r = Math.hypot(i - 4, j - 4), h = 0.22 + 0.95 * Math.exp(-r * r / 16) * (1 + 0.45 * Math.sin(i * 1.7 + j * 2.3)) + 0.16 * Math.sin(clock * 1.3 - r * 0.8) + 0.16 + heat[k] * 0.5;
          tmp.position.set(-3.95 + i * 0.68, h / 2, -3.95 + j * 0.68); tmp.scale.set(0.54, h, 0.54); tmp.updateMatrix(); nodes.setMatrixAt(k, tmp.matrix);
          nodes.setColorAt(k, mix.copy((i * 7 + j * 3) % 5 === 0 ? cU : (i + j) % 2 ? cL : cW).lerp(cO, heat[k]));
        }
        nodes.instanceMatrix.needsUpdate = true; nodes.instanceColor.needsUpdate = true;
      }

      const tags = tagsOf.get(slot);
      tags.forEach((t, i) => {
        v0.set(4.9, i * gap - 0.2, -4.9).project(cam);
        t.style.transform = `translate(${((v0.x + 1) / 2 * W0).toFixed(1)}px,${((1 - v0.y) / 2 * H0).toFixed(1)}px)`;
      });
      if (tags.length && boot > 0.8) slot.classList.add('placed');
      renderer.render(scene, cam);
      const busy = onBatt || grab || Math.abs(turn) > 0.1 || dim.some((d, i) => Math.abs(d - want[i]) > 0.02) || (ride && Math.abs(ridden - askedFor) > 0.01) || Math.abs(view.gap - gap) > 0.01;
      if (!still || busy) wake();
    }
    wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', () => { last = 0; wake(); });
  }
}
