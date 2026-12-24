/* 25 ta zal. Har birining arxitekturasi boshqacha; o'lchamlar umumiy:
   yo'lak z = 4 dan -33 gacha, eni -6.3..6.3, sahna z = -35.4, rasmlar z = -7, -13, -19. */
window.TK_HALLS = (() => {
const PI = Math.PI;
const COLS_Z = [2, -4, -10, -16, -22, -28, -34];      // ustunlar qatori
const BAYS_Z = [5, -1, -7, -13, -19, -25, -31, -37];  // ustunlar orasi

/* ---------- asboblar ---------- */
function kit(world, anim) {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  const M = (c, o) => { const p = Object.assign({roughness: .6, metalness: 0}, o || {}); p.color = lin(c); if (typeof p.emissive === "string") p.emissive = lin(p.emissive); return new THREE.MeshStandardMaterial(p); };
  const glow = (c, o) => new THREE.MeshBasicMaterial(Object.assign({color: lin(c)}, o || {}));
  const mesh = (g, m, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); (parent || world).add(o); return o; };
  const d = new THREE.Object3D();
  // bir xil detallar: [x,y,z, rx,ry,rz, sx,sy,sz, rang]
  function inst(g, m, list, parent) {
    const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((a, i) => {
      d.position.set(a[0], a[1], a[2]); d.rotation.set(a[3] || 0, a[4] || 0, a[5] || 0);
      const s = a[6] == null ? 1 : a[6]; d.scale.set(s, a[7] == null ? s : a[7], a[8] == null ? s : a[8]); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); if (a[9]) im.setColorAt(i, lin(a[9]));
    });
    im.frustumCulled = false; (parent || world).add(im); return im;
  }
  function tex(w, h, draw, rx, ry) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
    return t;
  }
  const lathe = (p, seg) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(a[0], a[1])), seg || 24);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cyl = (a, b, h, s, open) => new THREE.CylinderGeometry(a, b, h, s || 16, 1, !!open);
  // parametrik sirt
  function surf(nu, nv, fn) {
    const p = [], uv = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; ix.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const tube = (pts, r, seg, rs) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg || 24, r, rs || 8);
  // ark chizig'i: w - yarim eni, s - ustun balandligi, h - ark balandligi
  function arch(p, type, w, s, h) {
    p.moveTo(-w, 0); p.lineTo(-w, s);
    if (type === "round") p.absellipse(0, s, w, h, PI, 0, true);
    else if (type === "gothic") { p.bezierCurveTo(-w, s + h * .5, -w * .45, s + h * .82, 0, s + h); p.bezierCurveTo(w * .45, s + h * .82, w, s + h * .5, w, s); }
    else if (type === "east") { p.bezierCurveTo(-w, s + h * .52, -w * .72, s + h * .66, 0, s + h); p.bezierCurveTo(w * .72, s + h * .66, w, s + h * .52, w, s); }
    else if (type === "horse") { const R = w * 1.16, th = Math.acos(w / R), c = s + R * Math.sin(th); p.absarc(0, c, R, PI + th, -th, true); } // taqa ark
    else p.lineTo(w, s);
    p.lineTo(w, 0); p.lineTo(-w, 0); return p;
  }
  // arkali teshigi bor devor bo'lagi
  function archWall(W, H, dep, type, w, s, h) {
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.lineTo(-W / 2, 0);
    sh.holes.push(arch(new THREE.Path(), type, w, s, h));
    const g = new THREE.ExtrudeGeometry(sh, {depth: dep, bevelEnabled: false, curveSegments: 20});
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + .5, uv.getY(i) / H); return g;
  }
  // faqat ark hoshiyasi (ramka)
  function archRim(type, w, s, h, t, dep) {
    const sh = arch(new THREE.Shape(), type, w + t, s, h + t); sh.holes.push(arch(new THREE.Path(), type, w, s, h));
    return new THREE.ExtrudeGeometry(sh, {depth: dep, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 24});
  }
  const archFill = (type, w, s, h) => { const g = new THREE.ShapeGeometry(arch(new THREE.Shape(), type, w, s, h), 24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (2 * w) + .5, uv.getY(i) / (s + h)); return g; };
  // ikki yon devorga takrorlash
  const sides = (x, zs, y) => zs.flatMap(z => [[-x, y || 0, z, 0, PI / 2, 0], [x, y || 0, z, 0, -PI / 2, 0]]);
  const pairs = (x, zs, y) => zs.flatMap(z => [[-x, y || 0, z], [x, y || 0, z]]);

  /* gullar: bitta InstancedMesh ichida yig'iladi */
  const blooms = [], leaves = [];
  function petalGeo() {
    const p = [], c = [], ix = []; const ring = (n, len, w, tilt, off, shade) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * PI * 2 + off, ca = Math.cos(a), sa = Math.sin(a), b = p.length / 3;
        for (const [l, s, k] of [[0, 0, .45], [.5, -1, .85], [.5, 1, .85], [.9, -.6, 1], [.9, .6, 1], [1.02, 0, 1]]) {
          const r = l * len * Math.cos(tilt * (1 - l * .35)), y = l * len * Math.sin(tilt * (1 - l * .35)), q = s * w;
          p.push(ca * r - sa * q, y, sa * r + ca * q); c.push(shade * k, shade * k, shade * k);
        }
        ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4, b + 2, b + 3, b + 5, b + 4);
      }
    };
    ring(6, 1, .42, .3, 0, 1); ring(5, .78, .36, .85, .4, .93); ring(3, .52, .3, 1.3, .2, .84);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const bloom = (x, y, z, s, col, nx, ny, nz) => blooms.push([x, y, z, s, col, nx || 0, ny == null ? 1 : ny, nz || 0]);
  const leaf = (x, y, z, s, col) => leaves.push([x, y, z, rr(-1.4, 1.4), rr(0, 6.3), rr(-1.4, 1.4), s, s, s, col || ["#5f8a55", "#7ba06a", "#4a7346"][leaves.length % 3]]);
  function ball(x, y, z, r, n, cols, s, flat, green) { // gul shari
    for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - u * u), v = u * (flat || 1);
      bloom(x + Math.cos(a) * q * r, y + v * r, z + Math.sin(a) * q * r, (s || .16) * rr(.75, 1.2), cols[Math.floor(rnd() * cols.length)], Math.cos(a) * q, u, Math.sin(a) * q);
    }
    for (let i = 0; i < (green == null ? n * .7 : green); i++) { const a = rnd() * 6.28, u = rr(-1, .8), q = Math.sqrt(1 - u * u); leaf(x + Math.cos(a) * q * r * 1.08, y + u * r * (flat || 1) * 1.08, z + Math.sin(a) * q * r * 1.08, rr(.12, .22)); }
  }
  function garland(pts, n, cols, s, spread) { // egri chiziq bo'ylab gul
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    for (let i = 0; i < n; i++) { const p = c.getPoint(rnd()), w = spread || .25; const dx = rr(-w, w), dy = rr(-w, w), dz = rr(0, w);
      if (i % 5 < 3) bloom(p.x + dx, p.y + dy, p.z + dz, (s || .16) * rr(.7, 1.25), cols[i % cols.length], dx * 2, dy * 2, 1); else leaf(p.x + dx * 1.3, p.y + dy * 1.3, p.z + dz * .6, rr(.14, .26)); }
  }
  function flush() {
    if (blooms.length) {
      const im = new THREE.InstancedMesh(petalGeo(), new THREE.MeshStandardMaterial({roughness: .75, vertexColors: true, side: THREE.DoubleSide}), blooms.length);
      const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
      blooms.forEach((b, i) => { d.position.set(b[0], b[1], b[2]); n.set(b[5], b[6], b[7]); if (n.lengthSq() < 1e-5) n.set(0, 0, 1); d.quaternion.setFromUnitVectors(up, n.normalize()); d.rotateY(rnd() * 6.28); d.scale.setScalar(b[3]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, lin(b[4])); });
      im.frustumCulled = false; world.add(im);
    }
    if (leaves.length) {
      const g = surf(2, 4, (u, v) => [(u - .5) * .55 * Math.sin(PI * Math.min(1, v * .96 + .04)), v, Math.abs(u - .5) * .2 - v * v * .25]);
      inst(g, new THREE.MeshStandardMaterial({roughness: .7, side: THREE.DoubleSide}), leaves);
    }
  }
  const blobT = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(0,0,0,.5)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const ao = (list, r, o) => inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: blobT, transparent: true, depthWrite: false, opacity: o || .7, toneMapped: false}), list.map(p => [p[0], .016, p[2], -PI / 2, 0, 0, r]));
  const light = (c, i, dist, x, y, z) => { const l = new THREE.PointLight(lin(c), i, dist, 1.5); l.position.set(x, y, z); world.add(l); return l; };

  /* umumiy bo'laklar */
  function ground(map, o, w, len) { const f = mesh(new THREE.PlaneGeometry(w || 16.6, len || 50), M("#ffffff", Object.assign({map, roughness: .22, metalness: .05}, o || {})), 0, 0, -16); f.rotation.x = -PI / 2; return f; }
  function aisle(c, o, edge, edgeGlow) {
    const a = mesh(new THREE.PlaneGeometry(2.6, 41), M(c, Object.assign({roughness: .7}, o || {})), 0, .012, -11.5); a.rotation.x = -PI / 2;
    if (edge) inst(box(.07, .03, 41), edgeGlow ? glow(edge) : M(edge, {roughness: .3, metalness: .8}), [[-1.34, .02, -11.5], [1.34, .02, -11.5]]);
  }
  function stage(c, o, rim, rimGlow) { // yumaloq sahna
    mesh(cyl(3.9, 4, .15, 64), M(c, o), 0, .075, -35.4); mesh(cyl(3.3, 3.4, .15, 64), M(c, o), 0, .225, -35.4);
    const m = rimGlow ? glow(rim) : M(rim, {roughness: .3, metalness: .85});
    inst(new THREE.TorusGeometry(1, .012, 8, 96), m, [[0, .15, -35.4, PI / 2, 0, 0, 3.95, 3.95, 3], [0, .3, -35.4, PI / 2, 0, 0, 3.35, 3.35, 3]]);
  }
  function candles(x, zs, glassC, flameC) { // shisha shamdonlar
    const L = zs.flatMap((z, i) => [-x, x].map(sx => [sx, i % 2 ? .5 : .95, z]));
    inst(cyl(.13, .13, 1, 20, true), new THREE.MeshStandardMaterial({color: lin(glassC || "#ffffff"), transparent: true, opacity: .28, roughness: .05, side: THREE.DoubleSide, depthWrite: false}), L.map(a => [a[0], a[1] / 2, a[2], 0, 0, 0, 1, a[1], 1]));
    inst(cyl(.055, .055, 1, 12), M("#fff8ef", {emissive: "#ffcf90", emissiveIntensity: .25}), L.map(a => [a[0], a[1] * .3, a[2], 0, 0, 0, 1, a[1] * .6, 1]));
    flames(L.map(a => [a[0], a[1] * .6 + .09, a[2]]), flameC);
  }
  function flames(L, c, s) {
    inst(new THREE.SphereGeometry(.045, 8, 8), glow(c || "#ffd79a"), L.map(a => [a[0], a[1], a[2], 0, 0, 0, s || 1, (s || 1) * 1.9, s || 1]));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(L.flatMap(a => [a[0], a[1], a[2]]), 3));
    world.add(new THREE.Points(g, new THREE.PointsMaterial({size: .75 * (s || 1), map: haloT(), color: lin(c || "#ffc46e"), transparent: true, depthWrite: false, opacity: .5, blending: THREE.AdditiveBlending})));
  }
  let _h; const haloT = () => _h || (_h = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.3, "rgba(255,255,255,.35)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  function points(list, c, size, o) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list.flat(), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial(Object.assign({color: lin(c), size, map: haloT(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}, o || {}))); world.add(p); return p;
  }
  function sky(stops, extra) { // osmon gumbazi
    const t = tex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); stops.forEach(s => q.addColorStop(s[0], s[1])); g.fillStyle = q; g.fillRect(0, 0, w, h); if (extra) extra(g, w, h); });
    const s = mesh(new THREE.SphereGeometry(95, 48, 24), new THREE.MeshBasicMaterial({map: t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false}), 0, 0, -16); s.rotation.y = PI / 2; s.renderOrder = -10; return s;
  }
  const clouds = (n, c, y0, y1) => (g, w, h) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rr(y0, y1) * h, s = rr(20, 70); for (let k = 0; k < 9; k++) { const cx = x + rr(-s, s) * 1.6, cy = y + rr(-s, s) * .14, r = s * rr(.25, .6); const q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, c); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.save(); g.translate(cx, cy); g.scale(1, .42); g.translate(-cx, -cy); g.fillRect(cx - r, cy - r, r * 2, r * 2); g.restore(); } } };
  function urns(L, c, cols, o) { // toshdan gul vazalari
    inst(lathe([[0, 0], [.26, 0], [.26, .07], [.1, .14], [.08, .3], [.22, .5], [.34, .78], [.36, .92], [.42, .97], [.38, 1], [0, .98]], 28), M(c, o), L.map(p => [p[0], 0, p[1]])); ao(L.map(p => [p[0], 0, p[1]]), 1.1);
    L.forEach(p => ball(p[0], 1.28, p[1], .46, 46, cols, .17, .8));
  }
  function stands(L, c, cols, o, h) { // baland ingichka stend
    h = h || 1.55; inst(cyl(.025, .025, h, 8), M(c, o), L.flatMap(p => [[p[0] - .16, h / 2, p[1]], [p[0] + .16, h / 2, p[1]], [p[0], h / 2, p[1] - .16], [p[0], h / 2, p[1] + .16]]));
    inst(cyl(.24, .24, .035, 24), M(c, o), L.flatMap(p => [[p[0], .02, p[1]], [p[0], h, p[1]]])); ao(L.map(p => [p[0], 0, p[1]]), .9);
    L.forEach(p => ball(p[0], h + .3, p[1], .46, 46, cols, .17, .75));
  }
  function tree(L, trunk, cols, r, h, n) { // yumshoq tojli daraxt
    inst(cyl(.09, .17, h, 8), M(trunk, {roughness: .95}), L.map(p => [p[0], h / 2, p[1], 0, 0, rr(-.04, .04)]));
    const g = new THREE.SphereGeometry(1, 26, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + .1 * Math.sin(a.getX(i) * 9 + a.getY(i) * 7) * Math.cos(a.getZ(i) * 8) + .05 * Math.sin(a.getX(i) * 19) * Math.sin(a.getY(i) * 17); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } g.computeVertexNormals();
    const lt = tex(256, 256, (c, w) => { c.fillStyle = "#b8b8b8"; c.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { const v = Math.floor(rr(120, 255)); c.fillStyle = `rgb(${v},${v},${v})`; c.save(); c.translate(rnd() * w, rnd() * w); c.rotate(rnd() * 6.3); c.beginPath(); c.ellipse(0, 0, 8, 4, 0, 0, 7); c.fill(); c.restore(); } }, 3, 2);
    inst(g, new THREE.MeshStandardMaterial({roughness: .95, map: lt}), L.flatMap(p => Array.from({length: n || 7}, (_, i) => { const t = i ? rr(.45, .8) : 1; return [p[0] + (i ? rr(-r, r) * .85 : 0), h + (i ? rr(-.5, .6) * r : 0), p[1] + (i ? rr(-r, r) * .85 : 0), rr(0, 3), rr(0, 3), 0, r * t, r * t * .85, r * t, cols[i % cols.length]]; })));
  }
  const spin = (o, v) => anim.push(t => { o.rotation.y = t * v; });
  return {world, anim, rnd, rr, lin, M, glow, mesh, inst, tex, lathe, box, cyl, surf, tube, arch, archWall, archRim, archFill, sides, pairs, bloom, leaf, ball, garland, flush, ao, light, ground, aisle, stage, candles, flames, points, sky, clouds, urns, stands, tree, spin, haloT, PI, COLS_Z, BAYS_Z};
}

/* umumiy teksturalar */
const marble = (k, a, b, vein, n, tile) => k.tex(1024, 1024, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.strokeStyle = vein; for (let i = 0; i < (n || 22); i++) { g.globalAlpha = k.rr(.06, .26); g.lineWidth = k.rr(.6, 3); g.beginPath(); let x = k.rnd() * w, y = -20, v = k.rr(-30, 30); g.moveTo(x, y); while (y < h) { v += k.rr(-22, 22); v *= .85; x += v; y += k.rr(15, 45); g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; if (tile) { g.strokeStyle = tile; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }
}, 3, 9);
const noise = (k, base, dots, n, rx, ry, smin, smax) => k.tex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = k.rr(.15, .6); const s = k.rr(smin || 1, smax || 4); g.fillRect(k.rnd() * w, k.rnd() * h, s, s); } g.globalAlpha = 1; }, rx, ry);
function star8(g, x, y, r, r2) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r2 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
function girih(k, bg, line, c1, c2, rx, ry) { // sakkiz qirrali yulduz naqshi
  return k.tex(256, 256, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, w); g.lineWidth = 5; g.strokeStyle = line;
    for (const [x, y, c] of [[128, 128, c1], [0, 0, c2], [256, 0, c2], [0, 256, c2], [256, 256, c2]]) { star8(g, x, y, 84, 62); g.fillStyle = c; g.fill(); g.stroke(); star8(g, x, y, 36, 22); g.fillStyle = line; g.fill(); g.beginPath(); g.arc(x, y, 10, 0, 7); g.fillStyle = c; g.fill(); }
    g.lineWidth = 3; for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.strokeRect(-20, -20, 40, 40); g.restore(); } }, rx, ry);
}
function fluted(k, r, h, n) { // yo'lli klassik ustun tanasi
  return k.surf(n * 4, 10, (u, v) => { const a = -u * Math.PI * 2, t = r * (1 - .13 * v * v) * (1 - .055 * Math.pow(Math.abs(Math.sin(a * n / 2)), .7)); return [Math.cos(a) * t, v * h, Math.sin(a) * t]; });
}
const ringGeo = (R, r, s) => new THREE.TorusGeometry(R, r, 10, s || 90);

const H = [];
const add = h => H.push(h);

/* 1 ---------------------------------------------------------------- */
add({id: "klassik", sign: ["#3a1d3c", "#fff1f7", "#e8c27a"], name: "Binafsha oqshom", desc: "Arkali nishalar, LED chiziqlar, halqa qandillar", bg: "#1c0f22", fog: [22, 62],
  hemi: ["#ffeef6", "#5a3352", .75], sun: ["#fff4ea", .4], env: ["#f6d7ea", "#3a1d3c", "#ffd9a8"], text: {fill: "#fff1f7", glow: "#ff6fae", sub: "#ffe2b0"}, petal: "#f2b8b6", accent: "#8d3a78",
  build(k) {
    const {PI} = k, F = ["#ffffff", "#f7b8cc", "#e8508e", "#ffc9a3", "#c9b2f2", "#fde3ec"];
    this.floor = k.ground(marble(k, "#fbf4f6", "#f0e0ea", "#c79bb2", 22, "#ffffff"), {roughness: .14});
    k.aisle("#ffffff", {roughness: .3}, "#e8508e", true);
    const wall = k.M("#4a2549", {roughness: .85});
    k.inst(k.archWall(6, 9, .5, "round", 1.7, 4.9, 1.7), wall, k.sides(8.3, k.BAYS_Z));
    k.inst(k.archRim("round", 1.7, 4.9, 1.7, .09, .08), k.glow("#ffe3b8"), k.sides(7.82, k.BAYS_Z));
    [["#f4a7c0", "#fbe1ea"], ["#c9b2f2", "#efe6fd"], ["#ffc9a3", "#fff0e3"]].forEach((c, i) => {
      const t = k.tex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; g.fillRect(0, 0, w, h); });
      k.inst(k.archFill("round", 1.7, 4.9, 1.7), new THREE.MeshBasicMaterial({map: t}), k.sides(8.25, k.BAYS_Z.filter((_, j) => j % 3 === i)));
    });
    k.inst(k.box(.06, 8, .06), k.glow("#ff9cc4"), k.pairs(7.76, k.COLS_Z, 4.2));
    k.mesh(k.box(17, 9, .4), wall, 0, 4.5, -40);
    const c = k.mesh(new THREE.PlaneGeometry(17, 50), k.M("#1f1024", {roughness: 1}), 0, 9, -16); c.rotation.x = PI / 2;
    k.points(Array.from({length: 420}, () => [k.rr(-7.6, 7.6), k.rr(8.5, 8.9), k.rr(-39, 7)]), "#ffe7c2", .16);
    for (const z of [-6, -20, -31]) { const g = new THREE.Group(); g.position.set(0, 6.5, z); k.world.add(g);
      [[1.7, 0], [1.2, -.5], [.72, -.95]].forEach(([r, y]) => { k.mesh(ringGeo(r, .045), k.glow("#fff2dc"), 0, y, 0, g).rotation.x = PI / 2; });
      k.inst(new THREE.OctahedronGeometry(.06), k.M("#ffffff", {roughness: .05, metalness: .3, emissive: "#ffd9ea", emissiveIntensity: .6}), Array.from({length: 70}, (_, i) => { const a = i * .5, q = i % 3; return [Math.cos(a) * [1.7, 1.2, .72][q], [0, -.5, -.95][q] - .2 - (i % 4) * .13, Math.sin(a) * [1.7, 1.2, .72][q], 0, 0, 0, 1, 1.7, 1]; }), g);
      k.inst(k.cyl(.006, .006, 2.6, 4), k.M("#c9a259"), [0, 1, 2].map(i => [Math.cos(i * 2.1) * 1.7, 1.3, Math.sin(i * 2.1) * 1.7]), g); k.spin(g, .06); }
    k.light("#ffd6b8", 1.1, 24, 0, 5.4, -8); k.light("#ffd6b8", 1.1, 24, 0, 5.4, -24); k.light("#ff6fae", .9, 26, -5, 2.5, -16); k.light("#ffe2cc", 1, 16, 0, 5, -32);
    k.candles(1.8, [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30]);
    k.stands([[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.6, -33], [4.6, -33]], "#d8b46a", F, {metalness: .8, roughness: .3});
    k.stage("#fbf3f6", {roughness: .2}, "#ff7db1", true);
    k.mesh(ringGeo(2.9, .13, 120), k.M("#d8b46a", {metalness: .85, roughness: .25}), 0, 3.3, -36.4); k.mesh(ringGeo(3.12, .03, 120), k.glow("#fff0d8"), 0, 3.3, -36.3);
    for (let i = 0; i < 1000; i++) { const x = k.rr(-6, 6), y = k.rr(.3, 7.6); if (Math.hypot(x, y - 3.3) > 2.85) k.bloom(x, y, -37.3 + k.rr(0, .25), k.rr(.16, .3), F[i % 6], k.rr(-.4, .4), k.rr(-.3, .5), 1); }
  }});

/* 2 ---------------------------------------------------------------- */
add({id: "oqsaroy", pano: {src: "panorama/oqsaroy.jpg", eye: 3, z: 4, wall: 11, top: 13, front: -14, back: 13, k: .28, min: -6.4, fx: 4.7, fz: [0, -3.6, -7.2], fs: .9, tz: -9, cs: 1.35, couple: -11.6, stage: .5, name: 6.3}, exposure: .84, name: "Oq saroy", desc: "Yo'lli ustunlar, gumbazsimon shift, billur qandil", bg: "#f3ece0", fog: [30, 80],
  hemi: ["#fffaf0", "#cbb89a", .62], sun: ["#fff1d8", .55], env: ["#fffaf2", "#c9b594", "#ffe3b0"], text: {fill: "#9a6f2c", glow: "", sub: "#7a5a28"}, petal: "#fbe9e2", accent: "#b8924a",
  build(k) {
    const {PI} = k, gold = k.M("#d4aa58", {metalness: .9, roughness: .28}), white = k.M("#fbf6ec", {roughness: .5}), F = ["#ffffff", "#fff5ea", "#fbe3d6", "#f6d3c6"];
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#f7f0e4"; g.fillRect(0, 0, w, w); g.fillStyle = "#e3d3b6"; for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2]]) { g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x + 90, y); g.lineTo(x, y + 90); g.lineTo(x - 90, y); g.fill(); } g.strokeStyle = "#c9ae7e"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, w); g.moveTo(w, 0); g.lineTo(0, w); g.stroke(); }, 6, 18), {roughness: .12});
    k.aisle("#f5ead6", {roughness: .85}, "#d4aa58");
    k.inst(k.archWall(6, 6.4, .5, "round", 1.75, 3.6, 1.75), white, k.sides(8.6, k.BAYS_Z)); k.inst(k.archRim("round", 1.75, 3.6, 1.75, .12, .06), gold, k.sides(8.12, k.BAYS_Z));
    k.inst(k.archFill("round", 1.75, 3.6, 1.75), k.M("#e9dcc4", {roughness: .9, emissive: "#fff0d0", emissiveIntensity: .25}), k.sides(8.5, k.BAYS_Z));
    const P = k.pairs(6.7, k.COLS_Z);
    k.inst(fluted(k, .36, 5, 20), white, P.map(p => [p[0], .5, p[2]])); k.ao(P, 2);
    k.inst(k.lathe([[.6, 0], [.6, .2], [.5, .24], [.52, .34], [.42, .42], [.4, .5]], 32), white, P);
    k.inst(k.lathe([[.32, 0], [.36, .05], [.33, .1], [.4, .3], [.55, .5], [.5, .52], [0, .52]], 24), gold, P.map(p => [p[0], 5.45, p[2]]));
    k.inst(k.box(1.1, .16, 1.1), white, P.map(p => [p[0], 6.02, p[2]]));
    k.inst(k.box(1.2, .42, 50), white, [[-6.9, 6.3, -16], [6.9, 6.3, -16]]); k.inst(k.box(.1, .08, 50), gold, [[-6.28, 6.18, -16], [6.28, 6.18, -16], [-6.28, 6.48, -16], [6.28, 6.48, -16]]);
    // yarim silindr shift va qirralari
    const t = k.tex(256, 256, (g, w) => { g.fillStyle = "#fbf6ec"; g.fillRect(0, 0, w, w); g.strokeStyle = "#e2cfa6"; g.lineWidth = 8; g.strokeRect(22, 22, w - 44, w - 44); g.strokeStyle = "#d4aa58"; g.lineWidth = 3; g.strokeRect(40, 40, w - 80, w - 80); g.fillStyle = "#d4aa58"; star8(g, 128, 128, 34, 15); g.fill(); }, 7, 25);
    k.mesh(k.surf(28, 1, (u, v) => { const a = PI * u; return [Math.cos(a) * 6.5, 6.5 + Math.sin(a) * 3.6, 9 - v * 50]; }), k.M("#ffffff", {map: t, side: THREE.DoubleSide, roughness: .8, emissive: "#fff3dc", emissiveIntensity: .12}));
    k.inst(new THREE.TorusGeometry(6.45, .1, 8, 48, PI), gold, k.COLS_Z.map(z => [0, 6.5, z, 0, 0, 0, 1, .553, 1.6]));
    k.mesh(k.box(17.5, 11, .4), white, 0, 5.5, -40);
    // billur qandillar
    for (const z of [-7, -19, -31]) { const g = new THREE.Group(); g.position.set(0, 6.4, z); k.world.add(g);
      k.mesh(k.lathe([[0, -.9], [.1, -.8], [.05, -.6], [.16, -.3], [.06, 0], [.12, .3], [.03, .6], [.03, 3.6]], 16), gold, 0, 0, 0, g);
      const arms = [], fl = [], cr = []; [[1.35, 12, -.25], [.8, 8, .35]].forEach(([r, n, y]) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; arms.push([0, y, 0, 0, -a, 0, r / 1.35]); fl.push([Math.cos(a) * r, y + .32, Math.sin(a) * r]); for (let j = 0; j < 4; j++) cr.push([Math.cos(a) * r * (1 - j * .22), y - .12 - j * .13 + (j > 1 ? .06 : 0), Math.sin(a) * r * (1 - j * .22), 0, a, 0, 1, 1.8, 1]); } });
      k.inst(k.tube([[0, -.1, 0], [.5, -.3, 0], [1.1, -.2, 0], [1.35, .05, 0]], .022, 20, 6), gold, arms, g);
      k.inst(k.cyl(.03, .03, .2, 8), k.M("#fffaf0"), fl.map(p => [p[0], p[1] - .16, p[2]]), g);
      k.inst(new THREE.OctahedronGeometry(.055), k.M("#ffffff", {roughness: .02, metalness: .4, emissive: "#fff0d8", emissiveIntensity: .35}), cr, g); k.flames(fl.map(p => [p[0], p[1] + 6.4, p[2] + z]), "#ffdca6"); }
    k.light("#ffe6c2", .7, 24, 0, 5.4, -10); k.light("#ffe6c2", .7, 24, 0, 5.4, -27);
    k.urns([[-2.7, -4], [2.7, -4], [-2.7, -10], [2.7, -10], [2.7, -16], [-2.7, -22], [2.7, -28], [-4.4, -32.8], [4.4, -32.8]], "#f7f0e2", F);
    k.candles(1.75, [0, -7, -13, -19, -25, -31]);
    k.stage("#fbf6ec", {roughness: .25}, "#d4aa58");
    // ayvoncha: yarim doira ustunlar
    const R = Array.from({length: 7}, (_, i) => PI * (i / 6)).map(a => [Math.cos(a) * 3.4, .3, -36.2 - Math.sin(a) * 1.9]);
    k.inst(fluted(k, .19, 4.1, 14), white, R); k.inst(k.lathe([[.18, 0], [.28, .22], [.28, .28], [0, .28]], 16), gold, R.map(p => [p[0], 4.4, p[2]]));
    k.mesh(k.surf(40, 10, (u, v) => { const a = PI * u, b = v * PI / 2; return [Math.cos(a) * 3.65 * Math.cos(b), 4.95 + Math.sin(b) * 2, -36.2 - Math.sin(a) * 2.1 * Math.cos(b)]; }), k.M("#fffaf0", {side: THREE.DoubleSide, roughness: .5}));
    k.mesh(k.surf(40, 1, (u, v) => { const a = PI * u; return [Math.cos(a) * 3.68, 4.65 + v * .34, -36.2 - Math.sin(a) * 2.12]; }), k.M("#d4aa58", {metalness: .9, roughness: .3, side: THREE.DoubleSide}));
    k.mesh(new THREE.TorusGeometry(3.66, .12, 10, 60, PI), gold, 0, 4.95, -36.2).scale.y = .56;
    k.garland([[-3.5, .6, -35.8], [-3.6, 3, -35.9], [-2.6, 6, -35.9], [0, 7.2, -35.8], [2.6, 6, -35.9], [3.6, 3, -35.9], [3.5, .6, -35.8]], 420, F, .2, .34);
  }});

/* 3 ---------------------------------------------------------------- */
add({id: "samarqand", sign: ["#0c3a6e", "#fff2d0", "#e0b050"], nameY: 3.45, exposure: .86, name: "Samarqand", desc: "Moviy koshinlar, peshtoq va yulduzli gumbazlar", bg: "#0e2a4d", fog: [28, 75],
  hemi: ["#eaf6ff", "#8a6a45", .8], sun: ["#ffe8c2", .6], env: ["#d5ecff", "#1c4f86", "#ffd48a"], text: {fill: "#ffe7b0", glow: "#1d6fb8", sub: "#bfe8f2"}, petal: "#ffffff", accent: "#1c6ea8",
  build(k) {
    const {PI} = k, gold = k.M("#e0b050", {metalness: .85, roughness: .3}), F = ["#ffffff", "#fdf1dc", "#9fd3ea", "#3f8fcf", "#f6d98e"];
    const tile = girih(k, "#14538f", "#f3dfae", "#1d7fb4", "#2aa6b4", 3, 4), tile2 = girih(k, "#1b8fa3", "#fff2cf", "#14538f", "#0f3f77", 2, 5);
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#efe2c6"; g.fillRect(0, 0, w, w); g.strokeStyle = "#caa96a"; g.lineWidth = 5; star8(g, 256, 256, 230, 168); g.fillStyle = "#e6d2a8"; g.fill(); g.stroke(); star8(g, 256, 256, 110, 74); g.fillStyle = "#3c8fb0"; g.fill(); g.stroke(); for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { star8(g, x, y, 90, 60); g.fillStyle = "#1f5f95"; g.fill(); g.stroke(); } }, 5, 15), {roughness: .2});
    k.aisle("#0f4378", {roughness: .9, map: girih(k, "#0f3f77", "#d9b565", "#123a6b", "#16568f", 2, 28)}, "#e0b050");
    k.inst(k.archWall(6, 8, .9, "east", 1.95, 3.9, 2.3), k.M("#ffffff", {map: tile, roughness: .35}), k.sides(8.8, k.BAYS_Z));
    k.inst(k.archRim("east", 1.95, 3.9, 2.3, .16, .1), gold, k.sides(7.86, k.BAYS_Z));
    k.inst(k.archFill("east", 1.95, 3.9, 2.3), k.M("#ffffff", {map: tile2, roughness: .4, emissive: "#0c3a5c", emissiveIntensity: .3}), k.sides(8.7, k.BAYS_Z));
    k.inst(k.cyl(.16, .16, 7.6, 14), k.M("#2aa6b4", {roughness: .3}), k.pairs(7.8, k.COLS_Z, 3.8)); k.inst(k.lathe([[.16, 0], [.3, .2], [.2, .34], [.26, .5], [0, .5]], 14), gold, k.pairs(7.8, k.COLS_Z, 7.5));
    // gumbazlar
    const dt = k.tex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#0c3a6e"); q.addColorStop(1, "#1e8fb0"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "#f0cf86"; g.lineWidth = 3; const n = 16; for (let i = 0; i < n; i++) { const x = (i + .5) * w / n; for (let j = 0; j < 5; j++) { const y = h - 40 - j * 92, r = 27 - j * 2; star8(g, x + (j % 2 ? w / n / 2 : 0), y, r, r * .62); g.fillStyle = j % 2 ? "#f6e3b4" : "#49c3cf"; g.fill(); g.stroke(); } g.beginPath(); g.moveTo(i * w / n, h); g.lineTo(i * w / n, 0); g.globalAlpha = .4; g.stroke(); g.globalAlpha = 1; } });
    for (const z of [-4, -16, -28]) {
      k.mesh(k.surf(64, 18, (u, v) => { const a = u * PI * 2, b = v * PI / 2, r = 5.4 * Math.cos(b); return [Math.cos(a) * r, 8 + 4.2 * Math.pow(Math.sin(b), .85), z + Math.sin(a) * r]; }), k.M("#ffffff", {map: dt, side: THREE.DoubleSide, roughness: .4, emissive: "#164a78", emissiveIntensity: .35}));
      k.mesh(ringGeo(5.4, .13, 80), gold, 0, 8, z).rotation.x = PI / 2;
      // muqarnas belbog'i
      k.inst(k.archFill("east", .42, .25, .5), k.M("#c9963f", {side: THREE.DoubleSide, roughness: .35, metalness: .6}), Array.from({length: 32}, (_, i) => { const a = i / 32 * PI * 2; return [Math.cos(a) * 5.32, 7.45, z + Math.sin(a) * 5.32, 0, -a - PI / 2, 0]; }));
      const L = new THREE.Group(); L.position.set(0, 6.3, z); k.world.add(L); // fonus
      k.mesh(k.lathe([[.05, 1], [.12, .9], [.5, .5], [.55, .2], [.35, -.2], [.05, -.45], [0, -.6]], 8), new THREE.MeshStandardMaterial({color: k.lin("#ffcf7a"), emissive: k.lin("#ffb84a"), emissiveIntensity: .9, flatShading: true, transparent: true, opacity: .9}), 0, 0, 0, L); k.mesh(k.cyl(.012, .012, 5, 6), gold, 0, 3.4, 0, L); k.inst(new THREE.TorusGeometry(.53, .025, 6, 8), gold, [[0, .5, 0, PI / 2], [0, .2, 0, PI / 2, 0, 0, 1.05]], L); k.spin(L, .15);
    }
    { const s = new THREE.Shape(); s.moveTo(-8.8, -25); s.lineTo(8.8, -25); s.lineTo(8.8, 25); s.lineTo(-8.8, 25); for (const z of [-4, -16, -28]) { const h = new THREE.Path(); h.absarc(0, -(z + 16), 5.4, 0, PI * 2, true); s.holes.push(h); }
      const m = k.mesh(new THREE.ShapeGeometry(s, 48), k.M("#f1e4c8", {side: THREE.DoubleSide, roughness: .9}), 0, 8, -16); m.rotation.x = -PI / 2; }
    k.light("#ffd79a", 1, 22, 0, 6, -4); k.light("#ffd79a", 1, 22, 0, 6, -16); k.light("#ffd79a", 1, 22, 0, 6, -28); k.light("#ffe9c8", .9, 12, 0, 4, -32);
    k.urns([[-2.8, -4], [2.8, -4], [-2.8, -10], [2.8, -10], [2.8, -16], [-2.8, -22], [2.8, -28], [-4.5, -33], [4.5, -33]], "#1d7fb4", F, {roughness: .2});
    k.candles(1.8, [0, -7, -13, -19, -25, -31], "#bfe8ff");
    k.stage("#f1e4c8", {roughness: .3}, "#e0b050");
    // peshtoq
    k.mesh(k.archWall(13, 8, 1, "east", 3.1, 3.3, 3), k.M("#ffffff", {map: girih(k, "#14538f", "#f3dfae", "#2aa6b4", "#1d7fb4", 7, 4.5), roughness: .35}), 0, 0, -38.2); k.mesh(k.archRim("east", 3.1, 3.3, 3, .22, .14), gold, 0, 0, -37.2);
    k.mesh(k.box(17.6, 8, .3), k.M("#0f3f77"), 0, 4, -39.9);
    const mq = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j * 2; i++) mq.push([(i - (6 - j * 2) / 2) * .5, 4.75 + j * .44, -38 + j * .12]); k.inst(k.archFill("east", .22, .2, .24), k.M("#f0cf86", {side: THREE.DoubleSide, emissive: "#ffb84a", emissiveIntensity: .35}), mq);
    k.garland([[-3.2, .5, -36.9], [-3.4, 2.6, -36.9], [-2.9, 4.6, -36.9]], 130, F, .2, .3); k.garland([[3.2, .5, -36.9], [3.4, 2.6, -36.9], [2.9, 4.6, -36.9]], 130, F, .2, .3);
  }});

/* 4 ---------------------------------------------------------------- */
add({id: "xiva", sign: ["#5f2a1a", "#fff0d2", "#e8b060"], signY: 4.6, rope: 2, nameY: 0, exposure: .9, name: "Xiva ayvoni", desc: "O'yma yog'och ustunlar, ochiq hovli, shom osmoni", bg: "#d98e62", fog: [34, 95], open: 1,
  hemi: ["#ffe9d0", "#7a4a2c", .7], sun: ["#ffb877", 1, [-9, 5, -8]], env: ["#ffd9b0", "#6a3d22", "#ffb86a"], text: {fill: "#fff0d2", glow: "#7a3a14", sub: "#ffd9a0"}, petal: "#ffd9c2", accent: "#8a4f27",
  build(k) {
    const {PI} = k, wood = k.M("#8a5430", {roughness: .65, map: k.tex(256, 256, (g, w) => { g.fillStyle = "#e9d2b8"; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(90,45,20,${k.rr(.05, .3)})`; g.lineWidth = k.rr(.5, 2.5); g.beginPath(); const x = k.rnd() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 8, 80, x - 8, 170, x, w); g.stroke(); } }, 1, 2)}), dark = k.M("#5f351c", {roughness: .6}), F = ["#e8573f", "#ffb45e", "#fff0dc", "#c93a4a", "#ffd98f"];
    k.sky([[0, "#3b3f78"], [.28, "#8a5f92"], [.42, "#e88a6a"], [.5, "#ffcf8e"], [1, "#e0a070"]], k.clouds(14, "rgba(255,190,140,.35)", .3, .46));
    const b = k.M("#d8a878", {roughness: .95, map: k.tex(256, 128, (g, w, h) => { g.fillStyle = "#d9b48c"; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { g.fillStyle = ["#f3d6ae", "#eecda2", "#f7deba"][(x + y + 9) % 3]; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }, 10, 8)});
    const gnd = k.mesh(new THREE.PlaneGeometry(90, 90), k.M("#c99a6c", {roughness: 1}), 0, -.06, -16); gnd.rotation.x = -PI / 2;
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#c98f5e"; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); g.rotate((i + j) % 2 * PI / 2); for (let q = -2; q < 2; q++) { g.fillStyle = ["#e0ac78", "#d89e69", "#e8b988", "#d2945f"][(q + i + j + 8) % 4]; g.fillRect(-62, q * 32 + 2, 124, 28); } g.restore(); } }, 4, 12), {roughness: .7});
    k.aisle("#9c2f2b", {roughness: .95, map: k.tex(256, 256, (g, w) => { g.fillStyle = "#b8403a"; g.fillRect(0, 0, w, w); g.fillStyle = "#f0d9ae"; g.fillRect(16, 0, 8, w); g.fillRect(w - 24, 0, 8, w); for (const y of [64, 192]) { g.fillStyle = "#2b2f55"; g.beginPath(); g.ellipse(128, y, 62, 46, 0, 0, 7); g.fill(); g.strokeStyle = "#f0d9ae"; g.lineWidth = 6; g.stroke(); g.fillStyle = "#e39a52"; star8(g, 128, y, 30, 16); g.fill(); } }, 1, 14)});
    // o'yma ustunlar
    const P = k.pairs(6.3, k.COLS_Z), prof = [[.2, 0], [.16, .12], [.3, .35], [.36, .62], [.28, .92], [.13, 1.1], [.2, 1.2], [.24, 1.5], [.22, 3], [.16, 4.8], [.14, 5.1], [.22, 5.2], [.14, 5.3]];
    k.inst(k.lathe(prof, 28), wood, P.map(p => [p[0], .35, p[2]])); k.inst(k.lathe([[.55, 0], [.5, .12], [.34, .3], [.22, .36], [0, .36]], 8), k.M("#e9d8bd", {roughness: .8, flatShading: true}), P); k.ao(P, 1.7);
    k.inst(ringGeo(1, .06, 32), dark, P.flatMap(p => [[p[0], 1.5, p[2], PI / 2, 0, 0, .25], [p[0], 2.2, p[2], PI / 2, 0, 0, .25], [p[0], 2.9, p[2], PI / 2, 0, 0, .24], [p[0], 3.6, p[2], PI / 2, 0, 0, .225]]));
    k.inst(k.box(.36, .24, 1.5), dark, P.map(p => [p[0], 5.75, p[2]])); k.inst(k.box(.36, .2, 2.3), wood, P.map(p => [p[0], 5.96, p[2]]));
    k.inst(k.box(.42, .42, 44), dark, [[-6.3, 6.27, -15], [6.3, 6.27, -15]]);
    // bo'yalgan to'sinli shift
    const ct = k.tex(512, 512, (g, w) => { g.fillStyle = "#a8552d"; g.fillRect(0, 0, w, w); for (const [x, y] of [[128, 128], [384, 384], [384, 128], [128, 384]]) { g.strokeStyle = "#ffe3a8"; g.lineWidth = 6; g.strokeRect(x - 108, y - 108, 216, 216); star8(g, x, y, 92, 64); g.fillStyle = "#1f7f86"; g.fill(); g.stroke(); star8(g, x, y, 48, 28); g.fillStyle = "#d9472f"; g.fill(); g.stroke(); } }, 3, 10);
    const c = k.mesh(new THREE.PlaneGeometry(14, 44), k.M("#ffffff", {map: ct, roughness: .8, emissive: "#6a3416", emissiveIntensity: .5}), 0, 6.75, -15); c.rotation.x = PI / 2;
    k.inst(k.box(13.6, .24, .2), dark, Array.from({length: 22}, (_, i) => [0, 6.62, 6 - i * 2])); k.mesh(k.box(14.6, .3, 45), k.M("#b07a4a"), 0, 6.95, -15);
    // hovli devorlari, minora va gumbazlar
    k.inst(k.box(1, 5, 70), b, [[-17, 2.5, -20], [17, 2.5, -20]]); k.inst(k.box(1.06, .5, .7), b, Array.from({length: 46}, (_, i) => [i % 2 ? -17 : 17, 5.2, 14 - i * 1.5]));
    k.inst(k.archFill("east", 1.5, 2, 1.3), k.M("#4a2a18"), [4, -5, -14, -23, -32].flatMap(z => [[-16.45, .2, z, 0, PI / 2, 0], [16.45, .2, z, 0, -PI / 2, 0]]));
    const mt = k.tex(256, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = ["#d9b088", "#1f8f96", "#e9c9a0", "#1a5f8a"][i % 4]; g.fillRect(0, i * h / 16, w, h / 16); } }, 1, 1);
    k.inst(k.lathe([[2.1, 0], [1.7, 8], [1.25, 14], [1.6, 14.3], [1.6, 15.2], [1.1, 15.6], [.8, 16.6], [0, 17.4]], 32), k.M("#ffffff", {map: mt, roughness: .6}), [[-27, 0, -34], [25, 0, -52, 0, 0, 0, .9]]);
    k.inst(k.lathe([[3.4, 0], [3.4, 3.5], [3.7, 4.4], [3.4, 6], [1.8, 7.8], [0, 8.8]], 32), k.M("#1f9aa0", {roughness: .35}), [[-24, 2, -14], [26, 2, -20]]);
    k.tree([[-11, -3], [11.5, -10], [-11.5, -18], [11, -26], [-11, -32], [12, 3]], "#5a3a22", ["#5d7a3a", "#73904a", "#4c6a33"], 1.6, 3.2);
    k.inst(k.lathe([[.04, .6], [.22, .42], [.26, .2], [.18, 0], [.05, -.1], [0, -.14]], 8), new THREE.MeshStandardMaterial({color: k.lin("#ffcf7a"), emissive: k.lin("#ff9f3a"), emissiveIntensity: 1.1, flatShading: true}), [-1, -7, -13, -19, -25, -31].flatMap(z => [[-2.2, 4.9, z], [2.2, 5.2, z]])); k.inst(k.cyl(.01, .01, 1.4, 4), dark, [-1, -7, -13, -19, -25, -31].flatMap(z => [[-2.2, 6.1, z], [2.2, 6.2, z]]));
    k.light("#ffb060", 1, 18, 0, 4.6, -6); k.light("#ffb060", 1, 18, 0, 4.6, -18); k.light("#ffb060", 1.1, 16, 0, 4.6, -31);
    k.urns([[-2.8, -4], [2.8, -4], [-2.8, -10], [2.8, -10], [2.8, -16], [-2.8, -22], [2.8, -28], [-4.5, -33], [4.5, -33]], "#2a8f94", F, {roughness: .25});
    k.stage("#b4683a", {roughness: .6}, "#e8c07a");
    k.mesh(k.archWall(12.6, 6.7, .6, "east", 2.9, 3, 2.6), wood, 0, 0, -37.9); k.mesh(k.archRim("east", 2.9, 3, 2.6, .25, .15), dark, 0, 0, -37.3);
    k.mesh(k.archFill("east", 2.9, 3, 2.6), k.M("#ffffff", {map: girih(k, "#1f7f86", "#ffe3a8", "#8a2f25", "#16606c", 5, 5), emissive: "#123f44", emissiveIntensity: .4}), 0, 0, -37.8);
    k.garland([[-3, .5, -36.9], [-3.3, 2.5, -36.9], [-2.5, 4.6, -36.9], [0, 5.9, -36.9], [2.5, 4.6, -36.9], [3.3, 2.5, -36.9], [3, .5, -36.9]], 330, F, .21, .3);
  }});

/* 5 ---------------------------------------------------------------- */
add({id: "gotika", sign: ["#2a2036", "#fff0d6", "#c79a4a"], nameY: 7.5, nameZ: -38.8, name: "Gotik sobor", desc: "Nayza arklar, rangli vitrajlar, shamli g'ildiraklar", bg: "#171a2a", fog: [26, 72],
  hemi: ["#c9d2f2", "#3a3040", .55], sun: ["#dfe6ff", .35], env: ["#b9c4ee", "#2a2436", "#ffb968"], text: {fill: "#fff0d6", glow: "#b0552c", sub: "#ffd79a"}, petal: "#e9d8f2", accent: "#4c4a78",
  build(k) {
    const {PI} = k, st = k.tex(512, 512, (g, w) => { g.fillStyle = "#b9b4ae"; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 190 + k.rr(-14, 18); g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60); } }, 2, 3), stone = k.M("#b8b2b4", {roughness: .9, map: st}), plain = k.M("#a9a3a8", {roughness: .85}), iron = k.M("#25222a", {roughness: .5, metalness: .7}), F = ["#7d1f3c", "#b23a5a", "#fff3ea", "#5a2a5c", "#e7c3cf"];
    this.floor = k.ground(k.tex(512, 512, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#3a3742" : "#8f8a92"; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = "#1f1d26"; g.lineWidth = 2; g.strokeRect(i * 128, j * 128, 128, 128); } }, 4, 12), {roughness: .18});
    k.aisle("#5c1428", {roughness: .95}, "#c79a4a");
    k.inst(k.archWall(6, 11, .7, "gothic", 1.45, 4.2, 3.4), stone, k.sides(8.7, k.BAYS_Z)); k.inst(k.archRim("gothic", 1.45, 4.2, 3.4, .2, .16), plain, k.sides(7.95, k.BAYS_Z));
    // vitraj
    const V = s => k.tex(384, 1024, (g, w, h) => { g.fillStyle = "#101018"; g.fillRect(0, 0, w, h); const P = [["#2f6fe0", "#7fc4ff", "#c43a5a", "#ffcf5a", "#3aa58a"], ["#a53ad0", "#ff8fb0", "#3a7fe0", "#ffd98a", "#58c4d0"]][s];
      for (let y = 0; y < 22; y++) for (let x = 0; x < 8; x++) { const cx = x * 48 + (y % 2) * 24, cy = y * 48; g.fillStyle = P[(x * 3 + y * 2 + (x * y) % 3) % 5]; g.globalAlpha = k.rr(.7, 1); g.beginPath(); g.moveTo(cx, cy - 46); g.lineTo(cx + 22, cy); g.lineTo(cx, cy + 46); g.lineTo(cx - 22, cy); g.fill(); } g.globalAlpha = 1;
      for (const y of [300, 560, 820]) { g.beginPath(); g.arc(w / 2, y, 108, 0, 7); g.fillStyle = "#101018"; g.fill(); for (let i = 0; i < 8; i++) { g.save(); g.translate(w / 2, y); g.rotate(i * PI / 4); g.fillStyle = P[i % 4]; g.beginPath(); g.ellipse(0, -62, 22, 36, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(w / 2, y, 24, 0, 7); g.fillStyle = "#ffe9a8"; g.fill(); }
      g.strokeStyle = "#101018"; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, 190); g.stroke(); });
    [0, 1].forEach(s => k.inst(k.archFill("gothic", 1.45, 4.2, 3.4), new THREE.MeshBasicMaterial({map: V(s), color: "#e2e2e2"}), k.sides(8.4, k.BAYS_Z.filter((_, i) => i % 2 === s))));
    // dasta ustunlar
    const P = k.pairs(6.9, k.COLS_Z), cl = P.flatMap(p => [[0, 0, .3], [.3, 0, .13], [-.3, 0, .13], [0, .3, .13], [0, -.3, .13], [.22, .22, .1], [-.22, .22, .1], [.22, -.22, .1], [-.22, -.22, .1]].map(q => [p[0] + q[0], 3.1, p[2] + q[1], 0, 0, 0, q[2], 6.2, q[2]])); k.inst(k.cyl(1, 1, 1, 14), plain, cl); k.ao(P, 2);
    k.inst(k.lathe([[.62, 0], [.62, .25], [.46, .5], [0, .5]], 8), plain, P); k.inst(k.lathe([[.4, 0], [.46, .1], [.4, .18], [.58, .42], [.58, .52], [0, .52]], 8), plain, P.map(p => [p[0], 5.95, p[2]]));
    // qovurg'ali gumbaz
    const H0 = 6.4, rise = 5, half = 6.9, gy = t => { const a = Math.abs(t); return rise * Math.pow(1 - Math.pow(a, 1.75), .62); };
    const rib = (z0, z1) => Array.from({length: 13}, (_, i) => { const t = -1 + i / 6; return [t * half, H0 + gy(t), z0 + (z1 - z0) * i / 12]; });
    k.COLS_Z.forEach((z, i) => { k.mesh(k.tube(rib(z, z), .16, 40, 8), plain); if (i < 6) { k.mesh(k.tube(rib(z, z - 6), .1, 40, 6), plain); k.mesh(k.tube(rib(z - 6, z), .1, 40, 6), plain); } });
    k.mesh(k.surf(40, 96, (u, v) => { const t = u * 2 - 1, z = 8 - v * 48, s = Math.abs(Math.sin((z - 2) / 6 * PI)); return [t * half * 1.02, H0 + .12 + gy(t) * (1 - .0 * s) + s * .7 * Math.pow(Math.abs(t), 2), z]; }), k.M("#6f6a7c", {side: THREE.DoubleSide, roughness: 1, emissive: "#1b1a30", emissiveIntensity: .6}));
    k.mesh(k.box(18, 14, .4), stone, 0, 7, -40);
    for (const z of [-7, -19, -30]) { const g = new THREE.Group(); g.position.set(0, 5.6, z); k.world.add(g); // sham g'ildiragi
      k.inst(ringGeo(1, .05, 48), iron, [[0, 0, 0, PI / 2, 0, 0, 1.6], [0, .75, 0, PI / 2, 0, 0, .9]], g); k.inst(k.box(3.2, .05, .06), iron, [[0, 0, 0], [0, 0, 0, 0, PI / 3], [0, 0, 0, 0, -PI / 3]], g); k.mesh(k.cyl(.03, .03, 5.5, 6), iron, 0, 2.7, 0, g);
      const C = []; for (let i = 0; i < 16; i++) C.push([Math.cos(i * PI / 8) * 1.6, .16, Math.sin(i * PI / 8) * 1.6]); for (let i = 0; i < 8; i++) C.push([Math.cos(i * PI / 4) * .9, .91, Math.sin(i * PI / 4) * .9]); k.inst(k.cyl(.04, .04, .3, 8), k.M("#f6ecd8"), C, g); k.flames(C.map(p => [p[0], p[1] + 5.83, p[2] + z])); }
    k.light("#ffb866", 1.2, 20, 0, 5.2, -7); k.light("#ffb866", 1.2, 20, 0, 5.2, -19); k.light("#ffb866", 1.2, 20, 0, 5.2, -30); k.light("#8fa8ff", .7, 26, 6, 4, -14);
    k.candles(1.8, [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30]);
    k.stands([[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.7, -33], [4.7, -33]], "#2b2730", F, {metalness: .7, roughness: .4});
    k.stage("#8f8a92", {roughness: .5}, "#c79a4a");
    // atirgul deraza
    const rt = k.tex(1024, 1024, (g, w) => { const c = w / 2; g.fillStyle = "#101018"; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); const col = ["#3a7fe0", "#c43a6a", "#ffcf5a", "#7a3ad0", "#3ab0a0"]; [[16, 400, 64, 96], [16, 262, 40, 66], [8, 138, 40, 62]].forEach(([n, r, a, b], q) => { for (let i = 0; i < n; i++) { g.save(); g.translate(c, c); g.rotate(i / n * PI * 2 + q * .2); g.fillStyle = col[(i + q) % 5]; g.beginPath(); g.ellipse(0, -r, a, b, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(0, -r, a * .4, b * .5, 0, 0, 7); g.fill(); g.restore(); } }); g.beginPath(); g.arc(c, c, 62, 0, 7); g.fillStyle = "#ffe9a8"; g.fill(); });
    k.mesh(new THREE.CircleGeometry(2.9, 64), new THREE.MeshBasicMaterial({map: rt, color: "#eeeeee"}), 0, 4.4, -39.7); k.mesh(ringGeo(2.98, .2, 80), plain, 0, 4.4, -39.6);
    k.inst(k.archRim("gothic", .75, 2, 1.3, .12, .2), plain, [-5, -3.4, 3.4, 5].map(x => [x, .3, -38.6])); k.mesh(k.archRim("gothic", 2.7, 3.1, 3.2, .16, .3), k.M("#c79a4a", {metalness: .8, roughness: .35}), 0, .3, -37);
    k.garland([[-2.8, .5, -36.6], [-2.9, 3, -36.6], [-1.8, 5.2, -36.6], [0, 6.6, -36.6], [1.8, 5.2, -36.6], [2.9, 3, -36.6], [2.8, .5, -36.6]], 360, F, .2, .3);
  }});

/* 6 ---------------------------------------------------------------- */
add({id: "oranjereya", sign: ["#fbfaf4", "#2f5a45", "#8a9a5c"], nameY: 0, exposure: .84, name: "Shisha oranjereya", desc: "Temir karkas va shisha tom, yashil o'simliklar, kun nuri", bg: "#dcebe6", fog: [34, 90], open: 1,
  hemi: ["#f6fffb", "#8fa583", .75], sun: ["#fff6dc", 1, [6, 14, 2]], env: ["#eefaf6", "#8fae93", "#fff0cc"], text: {fill: "#2f5a45", glow: "", sub: "#5a7a4a"}, petal: "#ffffff", accent: "#4d7a5f",
  build(k) {
    const {PI} = k, iron = k.M("#23302c", {roughness: .45, metalness: .5}), gl = new THREE.MeshStandardMaterial({color: k.lin("#d8f2ee"), transparent: true, opacity: .14, roughness: .03, metalness: .2, side: THREE.DoubleSide, depthWrite: false}), F = ["#ffffff", "#fff4e6", "#f9d9d0", "#e9eecb"];
    k.sky([[0, "#7fb6dc"], [.4, "#cfe7f0"], [.5, "#f4f8ee"], [1, "#b9cfae"]], k.clouds(22, "rgba(255,255,255,.6)", .15, .44));
    const gr = k.mesh(new THREE.PlaneGeometry(120, 120), k.M("#86a56c", {roughness: 1}), 0, -.05, -16); gr.rotation.x = -PI / 2;
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#d9d3c4"; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 224 + k.rr(-9, 12); g.fillStyle = `rgb(${v},${v - 5},${v - 16})`; g.beginPath(); const x = i * 128 + 64, y = j * 128 + 64; for (let q = 0; q < 8; q++) g.lineTo(x + Math.cos(q * PI / 4 + PI / 8) * 66, y + Math.sin(q * PI / 4 + PI / 8) * 66); g.fill(); g.fillStyle = "#6f8a78"; g.save(); g.translate(i * 128, j * 128); g.rotate(PI / 4); g.fillRect(-17, -17, 34, 34); g.restore(); } }, 5, 15), {roughness: .4});
    k.aisle("#fbfaf4", {roughness: .9});
    // karkas: devor, qiya tom, fonar
    const prof = [[-8, 0], [-8, 5], [-2, 8.6], [-2, 9.6], [0, 10.4], [2, 9.6], [2, 8.6], [8, 5], [8, 0]], seg = [];
    const bar = (x0, y0, x1, y1, z, t) => { const L = Math.hypot(x1 - x0, y1 - y0); seg.push([(x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0), L, t, t]); };
    k.COLS_Z.concat(8, -40).forEach(z => prof.slice(1).forEach((p, i) => bar(...prof[i], ...p, z, .14))); for (let z = 5; z > -40; z -= 2) prof.slice(1).forEach((p, i) => bar(...prof[i], ...p, z, .035));
    k.inst(k.box(1, 1, 1), iron, seg); k.inst(k.box(.1, .1, 48), iron, [[-8, 5, -16], [8, 5, -16], [-5, 6.8, -16], [5, 6.8, -16], [-2, 8.6, -16], [2, 8.6, -16], [-2, 9.6, -16], [2, 9.6, -16], [0, 10.4, -16]]); k.inst(k.box(.05, .05, 48), iron, [[-8, 1, -16], [8, 1, -16], [-8, 2.4, -16], [8, 2.4, -16], [-8, 3.8, -16], [8, 3.8, -16]]);
    k.inst(new THREE.TorusGeometry(1, .04, 6, 32, PI / 2), iron, k.COLS_Z.flatMap(z => [[-5.9, 3.1, z, 0, 0, PI / 2, 2.1, 2.1, 1], [5.9, 3.1, z, 0, 0, 0, 2.1, 2.1, 1]]));
    k.mesh(k.surf(8, 1, (u, v) => { const p = prof[Math.min(8, Math.round(u * 8))]; return [p[0], p[1], 8 - v * 48]; }), gl);
    k.inst(k.box(.5, .7, 48), k.M("#efe9dc", {roughness: .8}), [[-8, .35, -16], [8, .35, -16]]);
    // o'simliklar
    const palm = k.surf(4, 12, (u, v) => { const w = .26 * Math.sin(PI * Math.min(1, v * .95 + .05)); return [(u - .5) * 2 * w, v * 1.2 - v * v * 1.1 + Math.abs(u - .5) * .12, v * 1.9]; }), pm = new THREE.MeshStandardMaterial({roughness: .6, side: THREE.DoubleSide}), pl = [];
    const spots = k.COLS_Z.flatMap(z => [[-6.9, z], [6.9, z]]).concat([[-7, -38], [7, -38]]); spots.forEach(([x, z]) => { for (let i = 0; i < 16; i++) pl.push([x, .9 + i * .09, z, -k.rr(.1, .9), i * 2.4, 0, k.rr(.7, 1.15), null, null, ["#3f7a4a", "#5b9a58", "#2f6640", "#7bb06a"][i % 4]].map((q, j) => q == null && (j === 7 || j === 8) ? undefined : q)); });
    k.inst(palm, pm, pl); k.inst(k.lathe([[0, 0], [.34, 0], [.44, .75], [.48, .8], [.44, .86], [0, .8]], 24), k.M("#c8714a", {roughness: .85}), spots.map(p => [p[0], 0, p[1]])); k.ao(spots.map(p => [p[0], 0, p[1]]), 1.6, .5);
    k.COLS_Z.slice(0, 6).forEach((z, i) => { for (let q = 0; q < 110; q++) { const t = k.rnd(), x = -5 + t * 10, y = 7.3 - Math.sin(t * PI) * -.6 - k.rnd() * k.rnd() * 1.9; k.leaf(x, y, z - 3 + k.rr(-.4, .4), k.rr(.16, .32)); if (q % 5 === 0) k.bloom(x, y - .05, z - 3 + k.rr(-.4, .4), .15, F[q % 4], 0, -.3, 1); } }); k.inst(k.cyl(.05, .05, 10.4, 8), iron, k.COLS_Z.slice(0, 6).map(z => [0, 7.4, z - 3, 0, 0, PI / 2]));
    k.tree([[-13, 0], [13, -6], [-14, -12], [14, -18], [-13, -25], [13.5, -31], [-14, -38], [14, 6], [-5, -48], [5, -50], [0, -54]], "#6a5138", ["#5f8f4e", "#78a75e", "#4c7a44"], 2.3, 4);
    // lampochkalar
    const bl = []; for (let z = 1; z > -34; z -= 3) for (const x of [-3, -1, 1, 3]) bl.push([x, 5.6 + Math.sin(x * 3 + z) * .45, z]); k.inst(k.cyl(.008, .008, 3, 4), iron, bl.map(p => [p[0], p[1] + 1.5, p[2]])); k.flames(bl, "#ffe0a0", 1.1);
    k.urns([[-2.7, -4], [2.7, -4], [-2.7, -10], [2.7, -10], [2.7, -16], [-2.7, -22], [2.7, -28], [-4.6, -33], [4.6, -33]], "#f4efe4", F, {roughness: .8});
    k.stage("#f4efe4", {roughness: .5}, "#23302c");
    k.mesh(k.archRim("round", 2.8, 3, 2.8, .07, .07), iron, 0, .3, -37.2); k.mesh(k.archRim("round", 2.3, 3, 2.3, .05, .07), iron, 0, .3, -37.6);
    k.garland([[-2.9, .5, -36.9], [-2.9, 3, -36.9], [-2, 5.3, -36.9], [0, 6.2, -36.9], [2, 5.3, -36.9], [2.9, 3, -36.9], [2.9, .5, -36.9]], 620, F, .2, .42);
    for (let i = 0; i < 260; i++) k.leaf(k.rr(-3.4, 3.4), k.rr(3.5, 6.6), -37 + k.rr(-.2, .2), k.rr(.16, .3));
  }});

/* 7 ---------------------------------------------------------------- */
add({id: "bog", sign: ["#fffdf8", "#b03a6a", "#c9a259"], nameY: 7.3, rope: .1, signY: 4.1, exposure: .86, name: "Gulli bog'", desc: "Ochiq osmon ostida gul arklari yo'lagi", bg: "#cfe6ee", fog: [36, 100], open: 1,
  hemi: ["#f4fbff", "#7f9a5c", .8], sun: ["#fff2d0", 1.15, [8, 12, 4]], env: ["#e6f4fb", "#8fae70", "#fff0c8"], text: {fill: "#b03a6a", glow: "", sub: "#6a7f3a"}, petal: "#ffc9d8", accent: "#d0688f",
  build(k) {
    const {PI} = k, white = k.M("#fffdf8", {roughness: .6}), F = ["#ff9fbe", "#ffffff", "#ffd1a8", "#f06a98", "#fff0c0", "#e6b8f0"];
    k.sky([[0, "#4f9ede"], [.35, "#a8d8f2"], [.5, "#f2f7ea"], [1, "#a8c888"]], k.clouds(26, "rgba(255,255,255,.75)", .12, .44));
    const gt = k.tex(512, 512, (g, w) => { g.fillStyle = "#6f9a48"; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { g.strokeStyle = ["#86b058", "#5d8a3c", "#9cc46a", "#4f7a34"][i % 4]; g.globalAlpha = .5; g.beginPath(); const x = k.rnd() * w, y = k.rnd() * w; g.moveTo(x, y); g.lineTo(x + k.rr(-4, 4), y - k.rr(3, 10)); g.stroke(); } }, 24, 24);
    this.floor = k.mesh(new THREE.PlaneGeometry(130, 130), k.M("#ffffff", {map: gt, roughness: 1}), 0, 0, -16); this.floor.rotation.x = -PI / 2;
    k.aisle("#fffaf0", {roughness: .95}); for (let i = 0; i < 420; i++) { const s = i % 2 ? 1 : -1; k.bloom(s * k.rr(1.35, 1.75), .05, k.rr(-32, 4), k.rr(.1, .2), F[i % 6], k.rr(-.3, .3), 1, k.rr(-.3, .3)); }
    // gul arklari: yo'lak ustida
    [1, -5, -11, -17, -23, -29].forEach((z, i) => { const a = new THREE.TorusGeometry(3.5, .07, 8, 60, PI); k.mesh(a, white, 0, 1.9, z); k.inst(k.cyl(.07, .07, 1.9, 8), white, [[-3.5, .95, z], [3.5, .95, z]]); const C = [[F[0], F[3], F[1]], [F[1], F[4], F[2]], [F[5], F[1], F[0]]][i % 3];
      const pts = Array.from({length: 13}, (_, q) => { const t = PI - q / 12 * PI; return [Math.cos(t) * 3.5, 1.9 + Math.sin(t) * 3.5, z]; }); pts.unshift([-3.5, .1, z]); pts.push([3.5, .1, z]); k.garland(pts, 330, C, .2, .34); });
    // kesilgan butalar va oq panjara
    const hb = k.M("#5d8a44", {roughness: 1, map: noise(k, "#cfe0b8", ["#8fb070", "#ffffff", "#a8c888"], 2600, 6, 1, 2, 7)}); k.inst(k.box(1, 1.3, 46), hb, [[-7.6, .65, -15], [7.6, .65, -15]]); for (let i = 0; i < 260; i++) { const s = i % 2 ? 1 : -1; k.bloom(s * k.rr(7.1, 7.9), k.rr(1.1, 1.4), k.rr(-37, 7), k.rr(.13, .22), F[i % 6], -s * .5, 1, 0); }
    k.inst(new THREE.SphereGeometry(.75, 20, 14), hb, k.COLS_Z.flatMap(z => [[-7.6, 1.9, z], [7.6, 1.9, z]]));
    k.tree([[-12, 2], [12.5, -3], [-13, -8], [12, -14], [-12.5, -20], [13, -25], [-12, -31], [12.5, -37], [-13, -43], [13, 8]], "#6b4a35", ["#ffc1d6", "#ffd9e6", "#f79fbd"], 2.4, 3.6, 8); k.tree([[-22, -5], [23, -12], [-24, -22], [22, -32], [-20, -42], [20, -48], [0, -60], [-9, -56], [10, -57], [24, 4]], "#5a4530", ["#5f9048", "#79aa5a", "#4c7a3c"], 3.8, 5.4);
    // oq stullar qatori
    const CH = []; [-8.5, -10, -14.5, -16, -20.5, -22].forEach(z => [-5.6, -4.7, 4.7, 5.6].forEach(x => CH.push([x, z]))); k.inst(k.box(.5, .05, .5), white, CH.map(p => [p[0], .48, p[1]])); k.inst(k.cyl(.02, .02, .48, 6), white, CH.flatMap(p => [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(q => [p[0] + q[0], .24, p[1] + q[1]]))); k.inst(new THREE.TorusGeometry(.23, .02, 6, 20, PI), white, CH.flatMap(p => [[p[0], .85, p[1] + .23], [p[0], .68, p[1] + .23, 0, 0, 0, .7]])); k.inst(k.cyl(.018, .018, .4, 6), white, CH.flatMap(p => [[p[0] - .23, .67, p[1] + .23], [p[0] + .23, .67, p[1] + .23], [p[0], .78, p[1] + .23, 0, 0, 0, 1, 1.5, 1]]));
    k.stage("#fffaf0", {roughness: .7}, "#e6c07a");
    // gumbazli besedka
    const R = Array.from({length: 8}, (_, i) => i / 8 * PI * 2 + PI / 8).filter(a => Math.sin(a) < .5).map(a => [Math.cos(a) * 3.1, .3, -36 + Math.sin(a) * 2.2]); k.inst(fluted(k, .15, 3.9, 12), white, R);
    k.mesh(ringGeo(3.2, .14, 80), white, 0, 4.3, -36).rotation.x = PI / 2; k.world.children[k.world.children.length - 1].scale.y = .72;
    k.inst(new THREE.TorusGeometry(1, .02, 6, 30, PI / 2), white, Array.from({length: 16}, (_, i) => [0, 4.3, -36, 0, i / 16 * PI * 2, 0, 3.2, 2.1, 2.6])); k.mesh(new THREE.SphereGeometry(.16, 16, 12), k.M("#e6c07a", {metalness: .8, roughness: .3}), 0, 6.55, -36);
    k.garland(Array.from({length: 17}, (_, i) => { const a = PI * 2 * i / 16; return [Math.cos(a) * 3.2, 4.35, -36 + Math.sin(a) * 2.3]; }), 520, F, .22, .34); R.forEach(p => k.garland([[p[0], .4, p[2]], [p[0] + .1, 1.6, p[2]], [p[0], 3, p[2]]], 40, F, .16, .18));
    const bf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .22), new THREE.MeshBasicMaterial({color: "#ffb347", side: THREE.DoubleSide}), 24); k.world.add(bf); bf.frustumCulled = false; const o = new THREE.Object3D();
    k.anim.push(t => { for (let i = 0; i < 12; i++) { const x = Math.sin(t * .3 + i * 2) * 4.5, z = -3 * i + Math.cos(t * .4 + i) * 2, y = 1.8 + Math.sin(t * .9 + i * 1.7) * .7; for (const s of [0, 1]) { o.position.set(x, y, z); o.rotation.set(-PI / 2, 0, 0); o.rotateY((s ? 1 : -1) * (.3 + Math.abs(Math.sin(t * 9 + i)))); o.translateX((s ? -1 : 1) * .08); o.updateMatrix(); bf.setMatrixAt(i * 2 + s, o.matrix); } } bf.instanceMatrix.needsUpdate = true; });
  }});

/* 8 ---------------------------------------------------------------- */
add({id: "sohil", pano: {src: "panorama/sohil.jpg", eye: 3.3, z: 4, wall: 11, top: 13, front: -8, back: 13, k: .17, min: -2.4, fx: 3.5, fz: [1.4, -.6, -2.6], fs: .6, tz: -4.2, cs: 1.1, couple: -5.9, stage: 1.35, name: 6.1}, sign: ["#fffaf2", "#c2552c", "#d9a66a"], signY: 3.45, rope: 1.2, exposure: .9, name: "Dengiz sohili", desc: "Oq ipak chodir, palmalar va quyosh botishi", bg: "#f5b98a", fog: [45, 130], open: 1,
  hemi: ["#ffe6d2", "#b98a66", .75], sun: ["#ffc48a", 1.05, [-3, 4, -14]], env: ["#ffe0c8", "#c98a68", "#ffc07a"], text: {fill: "#ffffff", glow: "#d0552c", sub: "#fff0d8"}, petal: "#fff3ea", accent: "#e08a5a",
  build(k) {
    const {PI} = k, wood = k.M("#c9a27a", {roughness: .9}), F = ["#ffffff", "#ffb08a", "#ff7f6a", "#ffe3c8", "#ffd27a"];
    k.sky([[0, "#4a5f9c"], [.25, "#9a86b4"], [.4, "#f39a82"], [.485, "#ffd794"], [.5, "#fff0c0"], [1, "#e0b48a"]], (g, w, h) => { k.clouds(18, "rgba(255,170,150,.42)", .26, .46)(g, w, h); });
    const sunT = k.mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({color: "#fff3c8", fog: false, toneMapped: false}), 0, 8, -105); k.points([[0, 8, -103]], "#ffcf8a", 60, {opacity: .8});
    const sand = noise(k, "#ecd0a4", ["#fff0d0", "#cfa878", "#f6dfb8"], 5200, 14, 14, 1, 3);
    this.floor = k.mesh(new THREE.PlaneGeometry(140, 62), k.M("#ffffff", {map: sand, roughness: 1}), 0, 0, -12); this.floor.rotation.x = -PI / 2;
    const sea = k.mesh(new THREE.PlaneGeometry(260, 120, 80, 40), k.M("#3f8f9c", {roughness: .12, metalness: .35}), 0, -.25, -102); sea.rotation.x = -PI / 2; const a = sea.geometry.attributes.position, z0 = a.array.slice();
    k.anim.push(t => { for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(z0[i * 3] * .35 + t) * .14 + Math.sin(z0[i * 3 + 1] * .7 + t * 1.4) * .16); a.needsUpdate = true; }); const foam = k.mesh(new THREE.PlaneGeometry(140, 1), k.glow("#ffffff", {transparent: true, opacity: .6}), 0, .03, -43); foam.rotation.x = -PI / 2; k.anim.push(t => { foam.position.z = -42.6 + Math.sin(t * .6) * .6; foam.material.opacity = .45 + Math.sin(t * .6) * .2; });
    k.points(Array.from({length: 260}, () => { const z = k.rr(-100, -46); return [k.rr(-1, 1) * (2 + (-40 - z) * .11), .05, z]; }), "#fff0c0", .7, {opacity: .7});
    // taxta yo'lak
    const pl = []; for (let i = 0; i < 103; i++) pl.push([k.rr(-.04, .04), .03, 9 - i * .4, 0, k.rr(-.01, .01), 0, 1, 1, 1, ["#e6cba6", "#d9b88e", "#f0dabb"][i % 3]]); k.inst(k.box(2.7, .06, .36), new THREE.MeshStandardMaterial({roughness: .9}), pl);
    // ipak chodir
    const P = k.pairs(4.1, k.COLS_Z); k.inst(k.cyl(.06, .08, 5.2, 8), wood, P.map(p => [p[0], 2.6, p[2]])); k.inst(k.cyl(.05, .05, 8.6, 8), wood, k.COLS_Z.map(z => [0, 5.15, z, 0, 0, PI / 2])); k.ao(P, .8);
    const silk = new THREE.MeshStandardMaterial({color: k.lin("#fffaf4"), side: THREE.DoubleSide, roughness: .8, transparent: true, opacity: .86, emissive: k.lin("#ffd9bc"), emissiveIntensity: .25}); const cloth = k.surf(40, 12, (u, v) => [(v - .5) * 5.2, -Math.sin(u * PI) * 1.05 + Math.sin(v * PI * 8) * .05 * Math.sin(u * PI), -u * 6]); k.inst(cloth, silk, k.COLS_Z.slice(0, 6).map(z => [0, 5.2, z]));
    const cur = k.surf(24, 20, (u, v) => { const y = 1 - v, pinch = 1 - .72 * Math.exp(-Math.pow((v - .62) / .16, 2)); return [(u - .5) * 1.1 * pinch, y * 5.1, Math.sin(u * PI * 7) * .09 * (.4 + pinch)]; }); k.inst(cur, silk, P.map(p => [p[0], 0, p[2] + .02, 0, PI / 2, 0]));
    P.forEach((p, i) => k.ball(p[0] * .97, 2, p[2], .2, 14, F, .16, 1, 8));
    // palmalar
    const trunk = k.tube([[0, 0, 0], [.5, 2.4, 0], [.7, 4.8, 0], [1.4, 7, 0]], .17, 20, 8), fr = k.surf(6, 14, (u, v) => { const w = .42 * Math.sin(PI * Math.min(1, v * .93 + .06)), z = Math.floor(v * 28) % 2 ? 1 : .55; return [(u - .5) * 2 * w * z, v * 1.1 - v * v * 2.4 - Math.abs(u - .5) * .5, v * 3]; }); const T = [[-9, 1], [9.5, -4], [-10, -11], [9, -17], [-9.5, -24], [10, -30], [-13, -34], [14, -10], [-15, -5], [8.5, 6]];
    k.inst(trunk, k.M("#8f6a4a", {roughness: 1}), T.map((p, i) => [p[0], 0, p[1], 0, i * 1.3, 0, 1])); k.inst(fr, new THREE.MeshStandardMaterial({roughness: .7, side: THREE.DoubleSide}), T.flatMap((p, i) => { const r = i * 1.3; return Array.from({length: 13}, (_, q) => [p[0] + Math.cos(r) * 1.4, 7, p[1] - Math.sin(r) * 1.4, k.rr(-.25, .2), q * .483 * 1.0, 0, k.rr(.85, 1.1), undefined, undefined, ["#4f8a4a", "#6aa456", "#3f7644"][q % 3]]); }));
    const to = [-1, -7, -13, -19, -25, -31].flatMap(z => [[-2.5, z], [2.5, z]]); k.inst(k.cyl(.05, .03, 1.5, 8), k.M("#6a4a30"), to.map(p => [p[0], .75, p[1]])); k.flames(to.map(p => [p[0], 1.62, p[1]]), "#ffb050", 2);
    k.light("#ffb070", .8, 16, 0, 3, -8); k.light("#ffb070", .8, 16, 0, 3, -22); k.light("#ffd0a0", 1.2, 14, 0, 4, -31.5);
    k.stage("#e6cba6", {roughness: .9}, "#fff0d8"); k.inst(k.cyl(.07, .09, 5.4, 8), wood, [[-2.9, 2.9, -37], [2.9, 2.9, -37]]); k.mesh(k.cyl(.07, .07, 7, 8), wood, 0, 5.5, -37).rotation.z = PI / 2;
    k.inst(k.surf(30, 14, (u, v) => [(u - .5) * 1.5 * (1 - .5 * Math.sin(v * PI * .8)), (1 - v) * 5.4, Math.sin(u * PI * 9) * .1]), silk, [[-2.6, .2, -37], [2.6, .2, -37]]); k.mesh(k.surf(40, 8, (u, v) => [(u - .5) * 5.8, 5.5 - Math.sin(u * PI) * (.35 + v * .75), -37 + Math.sin(u * 20) * .05]), silk);
    k.garland([[-3.1, 3, -36.8], [-2.9, 5, -36.8], [-1.6, 5.7, -36.8], [0, 5.6, -36.8], [1.4, 5.7, -36.8]], 260, F, .24, .34); k.garland([[-3, .4, -36.6], [-2.6, .6, -36.3]], 60, F, .22, .4); k.garland([[3, .4, -36.6], [2.6, .6, -36.3]], 60, F, .22, .4);
  }});

/* 9 ---------------------------------------------------------------- */
add({id: "oydin", sign: ["#13224f", "#fff2d0", "#d9b266"], nameY: 7.1, rope: .1, signY: 4.4, name: "Oydin ko'l", desc: "Suv ustidagi yo'lak, uchar fonuslar va to'lin oy", bg: "#0a1430", fog: [30, 100], open: 1,
  hemi: ["#9db4f0", "#101a3a", .6], sun: ["#bcd0ff", .7, [4, 9, -14]], env: ["#8fa6e6", "#0d1738", "#ffc47a"], text: {fill: "#fff2d0", glow: "#ffb04a", sub: "#cfdcff"}, petal: "#ffe9b0", accent: "#2f4a94",
  build(k) {
    const {PI} = k, gold = k.M("#d9b266", {metalness: .9, roughness: .28}), F = ["#ffffff", "#dfe6ff", "#f9d5e4", "#ffe9c0"];
    k.sky([[0, "#060b20"], [.3, "#101e4c"], [.45, "#2b3f80"], [.5, "#56659c"], [1, "#0a1430"]], (g, w, h) => { for (let i = 0; i < 1400; i++) { g.fillStyle = "#fff"; g.globalAlpha = k.rr(.2, 1); const s = k.rnd() < .05 ? 2 : 1; g.fillRect(k.rnd() * w, k.rnd() * h * .48, s, s); } g.globalAlpha = 1; });
    const mt = k.tex(512, 512, (g, w) => { g.fillStyle = "#fdf6e2"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.clip(); for (let i = 0; i < 40; i++) { g.fillStyle = "#d9cfb6"; g.globalAlpha = k.rr(.08, .28); g.beginPath(); g.arc(k.rnd() * w, k.rnd() * w, k.rr(10, 70), 0, 7); g.fill(); } });
    k.mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshBasicMaterial({map: mt, transparent: true, fog: false, toneMapped: false}), 0, 17, -92); k.points([[0, 17, -91]], "#b9c8ff", 70, {opacity: .55});
    const water = k.mesh(new THREE.PlaneGeometry(200, 200, 90, 90), k.M("#16306e", {roughness: .1, metalness: .55}), 0, -.35, -30); water.rotation.x = -PI / 2; const wp = water.geometry.attributes.position, w0 = wp.array.slice(); k.anim.push(t => { for (let i = 0; i < wp.count; i++) wp.setZ(i, Math.sin(w0[i * 3] * .5 + t * .8) * .06 + Math.cos(w0[i * 3 + 1] * .6 + t) * .06); wp.needsUpdate = true; });
    k.points(Array.from({length: 320}, () => { const z = k.rr(-90, -42); return [k.rr(-1, 1) * (2 + (-40 - z) * .12), -.2, z]; }), "#dfe8ff", .55, {opacity: .7});
    // suzuvchi yo'lak: yumaloq maydonchalar
    const pier = k.M("#e9edf7", {roughness: .25, metalness: .1}); this.floor = k.mesh(new THREE.PlaneGeometry(13.4, 46), new THREE.MeshBasicMaterial({visible: false}), 0, 0, -14); this.floor.rotation.x = -PI / 2;
    k.mesh(k.box(5, .22, 43.6), pier, 0, -.11, -12.7); k.inst(k.box(.07, .05, 43.6), k.glow("#ffd48a"), [[-2.5, .02, -12.7], [2.5, .02, -12.7]]);
    const D = [[-5, -7], [5, -7], [-5, -13], [5, -13], [-5, -19], [5, -19], [4.4, -24], [-4.4, -28]]; k.inst(k.cyl(2, 2, .2, 48), pier, D.map(p => [p[0], -.1, p[1]])); k.inst(ringGeo(1.98, .03, 64), k.glow("#ffd48a"), D.map(p => [p[0], .01, p[1], PI / 2]));
    k.aisle("#dbe4fb", {roughness: .6, emissive: "#2a3a70", emissiveIntensity: .25});
    // ochiq marvarid ustunlar va oy arkalari
    k.COLS_Z.slice(0, 6).forEach(z => { k.mesh(new THREE.TorusGeometry(3.2, .05, 8, 90, PI * 1.5), gold, 0, 2.95, z).rotation.z = -PI / 4; k.mesh(new THREE.TorusGeometry(3.05, .018, 6, 90, PI * 1.5), k.glow("#ffe9bd"), 0, 2.95, z + .03).rotation.z = -PI / 4; k.garland([[-2.25, .5, z], [-3, 1.6, z], [-3.2, 3, z]], 70, F, .17, .24); });
    // nilufar va shamlar
    const lot = []; for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1; lot.push([s * k.rr(7.4, 22), -.22, k.rr(-44, 8)]); } lot.forEach((p, i) => { k.bloom(p[0], p[1] + .05, p[2], k.rr(.3, .5), F[i % 4]); }); k.inst(new THREE.CircleGeometry(.6, 20, .2, 5.9), k.M("#2f6a54", {side: THREE.DoubleSide}), lot.map(p => [p[0] + .3, -.22, p[2] + .2, -PI / 2, 0, k.rnd() * 6])); k.flames(lot.map(p => [p[0], .06, p[2]]), "#ffc46e", 1.5);
    // uchar fonuslar
    const L = Array.from({length: 130}, () => [k.rr(-22, 22), k.rr(4, 22), k.rr(-70, 4), k.rr(0, 6), k.rr(.6, 1.2)]).filter(p => Math.abs(p[0]) > 3.4 || p[1] > 8); const lg = k.lathe([[.2, 0], [.26, .3], [.3, .55], [.22, .72], [0, .76]], 10), li = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({color: k.lin("#ffb765"), emissive: k.lin("#ff9a3a"), emissiveIntensity: 1.15, side: THREE.DoubleSide}), L.length), o = new THREE.Object3D(); li.frustumCulled = false; k.world.add(li);
    const hl = k.points(L.map(p => [p[0], p[1] + .3, p[2]]), "#ffa54a", 2.2, {opacity: .35}); k.anim.push(t => { const q = hl.geometry.attributes.position; L.forEach((p, i) => { const y = p[1] + Math.sin(t * .4 + p[3]) * .5, x = p[0] + Math.sin(t * .2 + p[3]) * .4; o.position.set(x, y, p[2]); o.rotation.y = t * .2 + p[3]; o.scale.setScalar(p[4]); o.updateMatrix(); li.setMatrixAt(i, o.matrix); q.setXYZ(i, x, y + .3, p[2]); }); li.instanceMatrix.needsUpdate = true; q.needsUpdate = true; });
    k.candles(1.75, [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30], "#cfe0ff"); k.light("#ffc07a", 1, 18, 0, 4, -6); k.light("#ffc07a", 1, 18, 0, 4, -18); k.light("#ffd9a8", 1.4, 16, 0, 5, -31.5);
    const hill = k.surf(80, 1, (u, v) => { const x = (u - .5) * 190; return [x, v * (3 + 3.5 * Math.abs(Math.sin(x * .06 + 1)) + 1.4 * Math.sin(x * .21)), -88]; }); k.mesh(hill, new THREE.MeshBasicMaterial({color: "#0b1534", side: THREE.DoubleSide, fog: false}));
    k.mesh(k.cyl(5, 5, .22, 64), pier, 0, -.1, -35.4); k.stage("#eef1fa", {roughness: .25}, "#ffd48a", true); k.mesh(new THREE.TorusGeometry(3, .09, 12, 120), gold, 0, 3.4, -37); k.mesh(ringGeo(2.8, .03, 120), k.glow("#fff0cc"), 0, 3.4, -36.95);
    k.garland(Array.from({length: 12}, (_, i) => { const a = PI * .75 + i / 11 * PI * .95; return [Math.cos(a) * 3, 3.4 + Math.sin(a) * 3, -36.9]; }), 380, F, .22, .36); k.garland(Array.from({length: 6}, (_, i) => { const a = -.1 + i / 5 * PI * .4; return [Math.cos(a) * 3, 3.4 + Math.sin(a) * 3, -36.9]; }), 120, F, .2, .28);
  }});

/* 10 --------------------------------------------------------------- */
add({id: "artdeko", sign: ["#121014", "#ffe2a0", "#dcae55"], nameY: 4.75, rope: 5, name: "Art-deko", desc: "Qora marmar, oltin pog'onalar, quyosh naqshlari", bg: "#0c0b0d", fog: [26, 70],
  hemi: ["#fff0d6", "#2a2018", .6], sun: ["#ffe9c2", .45], env: ["#ffe9c8", "#1a1613", "#ffc46a"], text: {fill: "#ffe2a0", glow: "#b07a20", sub: "#f4e6c8"}, petal: "#f3dfb0", accent: "#8a6a2c",
  build(k) {
    const {PI} = k, gold = k.M("#dcae55", {metalness: .95, roughness: .22}), black = k.M("#17151a", {roughness: .25, metalness: .2}), F = ["#ffffff", "#fff3d6", "#f2dcae", "#fdf8ee"];
    this.floor = k.ground(k.tex(1024, 1024, (g, w) => { g.fillStyle = "#121014"; g.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { g.strokeStyle = "#8d8070"; g.globalAlpha = k.rr(.05, .25); g.lineWidth = k.rr(.5, 2); g.beginPath(); let x = k.rnd() * w, y = 0; g.moveTo(x, y); while (y < w) { x += k.rr(-40, 40); y += 35; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; g.strokeStyle = "#dcae55"; g.lineWidth = 7; for (let y = -256; y < w + 256; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 256); g.lineTo(w, y); g.stroke(); } g.lineWidth = 3; for (let y = -220; y < w + 256; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 256); g.lineTo(w, y); g.stroke(); } }, 1, 4), {roughness: .1, metalness: .2});
    k.aisle("#f3e7cc", {roughness: .6}, "#dcae55");
    k.inst(k.box(.4, 9.4, 50), black, [[-8.3, 4.7, -16], [8.3, 4.7, -16]]);
    // pog'onali pilyastrlar
    const S = [[.95, 7.4, .42], [.68, 8.1, .6], [.4, 8.8, .78]], B = [], G = []; k.COLS_Z.forEach(z => [-1, 1].forEach(s => S.forEach(([w, h, d], i) => { B.push([s * (8.1 - d / 2), h / 2, z, 0, 0, 0, d, h, w * 1.7]); for (const q of [-1, 1]) G.push([s * (8.1 - d), h / 2, z + q * w * .85, 0, 0, 0, .05, h, .05]); G.push([s * (8.1 - d / 2), h, z, 0, 0, 0, d + .05, .06, w * 1.7 + .05]); }))); k.inst(k.box(1, 1, 1), black, B); k.inst(k.box(1, 1, 1), gold, G); k.inst(k.box(.04, 8.2, .12), k.glow("#ffdb94"), k.pairs(7.3, k.COLS_Z, 4.2));
    // yelpig'ich panellar
    const fan = (n, R, cols) => k.tex(512, 512, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < n; i++) { const a = PI + i / n * PI, b = PI + (i + 1) / n * PI; g.beginPath(); g.moveTo(w / 2, w); g.arc(w / 2, w, 254, a, b); g.fillStyle = cols[i % 2]; g.fill(); } g.strokeStyle = "#fff0c4"; g.lineWidth = 6; for (const r of [251, 180, 100]) { g.beginPath(); g.arc(w / 2, w, r, PI, 0); g.stroke(); } g.beginPath(); g.arc(w / 2, w, 60, PI, 0); g.fillStyle = "#fff0c4"; g.fill(); });
    const ft = fan(17, 1, ["#dcae55", "#1d191c"]); k.inst(new THREE.PlaneGeometry(4, 4), k.M("#ffffff", {map: ft, transparent: true, metalness: .6, roughness: .35, emissive: "#6a4a14", emissiveIntensity: .35}), k.sides(8.02, k.BAYS_Z, 6.9)); k.inst(k.box(4, .08, .1), gold, k.sides(7.98, k.BAYS_Z, 4.9)); k.inst(k.box(.05, 4.4, .05), gold, k.BAYS_Z.flatMap(z => [-1.7, -1.5, 1.5, 1.7].flatMap(q => [[-8.05, 2.5, z + q], [8.05, 2.5, z + q]])));
    // pog'onali shift
    [[16.8, 9.4], [11.5, 9.9], [7.5, 10.4], [3.8, 10.9]].forEach(([w, y], i, A) => { const n = A[i + 1]; if (n) { const sw = (w - n[0]) / 2; k.inst(k.box(sw, .1, 50), black, [[-(n[0] + sw) / 2, y, -16], [(n[0] + sw) / 2, y, -16]]); k.inst(k.box(.08, .5, 50), black, [[-n[0] / 2, y + .25, -16], [n[0] / 2, y + .25, -16]]); k.inst(k.box(.07, .07, 50), gold, [[-n[0] / 2, y - .03, -16], [n[0] / 2, y - .03, -16]]); k.inst(k.box(.1, .05, 50), k.glow("#ffd48a"), [[-n[0] / 2 + .12, y + .14, -16], [n[0] / 2 - .12, y + .14, -16]]); } else k.mesh(k.box(w, .1, 50), k.M("#241d16"), 0, y, -16); });
    for (const z of [-7, -19, -30]) { const g = new THREE.Group(); g.position.set(0, 7.5, z); k.world.add(g); const R = []; [[1.5, 36, 1.1], [1.1, 28, 1.7], [.7, 18, 2.3], [.3, 8, 2.9]].forEach(([r, n, h]) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; R.push([Math.cos(a) * r, .9 - h / 2, Math.sin(a) * r, 0, 0, 0, 1, h, 1]); } }); k.inst(k.cyl(.028, .028, 1, 6), k.M("#fff6e0", {emissive: "#ffd48a", emissiveIntensity: .8, roughness: .1}), R, g); k.inst(k.cyl(1, 1, .12, 8), gold, [[0, .95, 0, 0, 0, 0, 1.65, 1, 1.65], [0, 1.1, 0, 0, 0, 0, 1.1, 1.4, 1.1]], g); k.mesh(k.cyl(.04, .04, 2.6, 6), gold, 0, 2.2, 0, g); }
    k.light("#ffd08a", 1.1, 22, 0, 5, -7); k.light("#ffd08a", 1.1, 22, 0, 5, -19); k.light("#ffd08a", 1.2, 20, 0, 5, -30); k.light("#fff0d0", .7, 14, 0, 3, 2);
    k.stands([[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.7, -33], [4.7, -33]], "#dcae55", F, {metalness: .95, roughness: .22}, 1.8); k.candles(1.8, [0, -7, -13, -19, -25, -31], "#ffe9c0");
    k.stage("#17151a", {roughness: .2}, "#dcae55"); k.mesh(k.box(17, 11, .3), black, 0, 5.5, -39.6);
    // quyosh devori
    const ray = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * PI, l = i % 2 ? 5.2 : 6.8; ray.push([Math.cos(a) * (1.9 + l / 2), .9 + Math.sin(a) * (1.9 + l / 2), -38.9, 0, 0, a, l, i % 2 ? .07 : .16, .12]); } k.inst(k.box(1, 1, 1), gold, ray); k.inst(new THREE.TorusGeometry(1, .035, 8, 60, PI), gold, [1.9, 2.6, 2.75].map(r => [0, .9, -38.6, 0, 0, 0, r, r, 1.6])); k.mesh(new THREE.TorusGeometry(2.25, .03, 8, 60, PI), k.glow("#ffe7b0"), 0, .9, -38.5);
    k.garland([[-3.6, .5, -36.6], [-3, .9, -36.8], [-2.6, .5, -36.5]], 110, F, .22, .4); k.garland([[3.6, .5, -36.6], [3, .9, -36.8], [2.6, .5, -36.5]], 110, F, .22, .4);
  }});

/* 11 --------------------------------------------------------------- */
add({id: "qish", sign: ["#123a5e", "#ffffff", "#9fdcff"], rope: .1, exposure: .86, name: "Qish ertagi", desc: "Muz kristallari, qorli archalar, shimol yog'dusi", bg: "#1b3a5c", fog: [28, 85], open: 1, snow: 1,
  hemi: ["#e2f3ff", "#6f93b4", .75], sun: ["#e6f2ff", .7, [5, 10, 3]], env: ["#e8f6ff", "#4a7aa6", "#bfe6ff"], text: {fill: "#ffffff", glow: "#4ab0ff", sub: "#d6f0ff"}, petal: "#ffffff", accent: "#4f8fc0",
  build(k) {
    const {PI} = k, ice = new THREE.MeshStandardMaterial({color: k.lin("#bfe6fb"), roughness: .06, metalness: .25, transparent: true, opacity: .78, flatShading: true, emissive: k.lin("#3f8fc4"), emissiveIntensity: .28}), snow = k.M("#f6fbff", {roughness: .9}), F = ["#ffffff", "#e3f3ff", "#bcdcf4", "#f3f8ff"];
    k.sky([[0, "#071a38"], [.3, "#12406a"], [.47, "#4f86ae"], [.5, "#a9cfe4"], [1, "#dfeffa"]], (g, w, h) => { for (let i = 0; i < 700; i++) { g.fillStyle = "#fff"; g.globalAlpha = k.rr(.2, .9); g.fillRect(k.rnd() * w, k.rnd() * h * .42, 1, 1); } g.globalCompositeOperation = "lighter"; for (const [c, y0] of [["70,255,190", .2], ["90,190,255", .28], ["190,120,255", .16]]) for (let x = 0; x < w; x += 3) { const y = h * (y0 + .05 * Math.sin(x * .012 + y0 * 40) + .02 * Math.sin(x * .05)), H = h * (.1 + .05 * Math.sin(x * .03 + y0 * 9)), q = g.createLinearGradient(0, y - H, 0, y); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(.85, `rgba(${c},.4)`); q.addColorStop(1, `rgba(${c},0)`); g.globalAlpha = .75; g.fillStyle = q; g.fillRect(x, y - H, 3, H); } g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; });
    const gr = k.mesh(new THREE.PlaneGeometry(130, 130, 50, 50), snow, 0, -.04, -16); gr.rotation.x = -PI / 2; { const a = gr.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); if (Math.abs(x) > 9) a.setZ(i, Math.max(0, Math.sin(x * .3) * Math.cos(a.getY(i) * .25) * 1.4 + (Math.abs(x) - 9) * .06)); } gr.geometry.computeVertexNormals(); }
    this.floor = k.ground(k.tex(1024, 1024, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 50, w / 2, w / 2, 700); q.addColorStop(0, "#e2f4fd"); q.addColorStop(1, "#b4d9ee"); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = "#ffffff"; for (let i = 0; i < 40; i++) { g.globalAlpha = k.rr(.2, .8); g.lineWidth = k.rr(.8, 3); g.beginPath(); let x = k.rnd() * w, y = k.rnd() * w, a = k.rnd() * 6.3; g.moveTo(x, y); for (let s = 0; s < 9; s++) { a += k.rr(-.6, .6); x += Math.cos(a) * 45; y += Math.sin(a) * 45; g.lineTo(x, y); } g.stroke(); } }, 2, 6), {roughness: .08, metalness: .15}, 14.6);
    k.aisle("#ffffff", {roughness: .95}, "#8fd8ff", true);
    // kristall ustunlar va ulardan arklar
    const cr = new THREE.CylinderGeometry(.0, 1, 1, 6), cb = new THREE.CylinderGeometry(1, .85, 1, 6), C = [], B = []; k.pairs(6.8, k.COLS_Z).forEach(p => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? k.rr(.25, .75) : 0, h = i ? k.rr(1.1, 3.6) : 5.6, w = i ? k.rr(.1, .24) : .34, tx = Math.sin(a) * r * .35, tz = -Math.cos(a) * r * .35; B.push([p[0] + Math.cos(a) * r, h * .4, p[2] + Math.sin(a) * r, tx, a, tz, w, h * .8, w]); C.push([p[0] + Math.cos(a) * r * (1 + .28 * h / 3), h * .8 + h * .1, p[2] + Math.sin(a) * r * (1 + .28 * h / 3), tx, a, tz, w, h * .2, w]); } }); k.inst(cb, ice, B); k.inst(cr, ice, C);
    const A = []; k.COLS_Z.slice(0, 6).forEach(z => { for (let i = 0; i <= 30; i++) { const t = i / 30 * PI, rx = 6.7, ry = 4.1; const x = Math.cos(t) * rx, y = 4.6 + Math.sin(t) * ry, out = k.rr(.35, 1.1); A.push([x + Math.cos(t) * out * .3, y + Math.sin(t) * out * .3, z + k.rr(-.1, .1), 0, 0, t - PI / 2 + k.rr(-.3, .3), .12, out, .12]); A.push([x, y, z, 0, 0, t, .13, .78, .13]); if (i % 2) A.push([x * .98, y - .35, z, PI, 0, 0, .05, k.rr(.3, .9), .05]); } }); k.inst(new THREE.CylinderGeometry(.15, 1, 1, 6), ice, A);
    k.points(Array.from({length: 260}, (_, i) => { const z = k.COLS_Z[i % 6], t = k.rnd() * PI; return [Math.cos(t) * 6.6, 4.6 + Math.sin(t) * 4, z + k.rr(-.2, .2)]; }), "#e6f8ff", .4);
    // archalar
    const T = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; T.push([s * k.rr(10, 30), k.rr(-60, 8), k.rr(1.1, 2.3)]); } for (let i = 0; i < 12; i++) T.push([k.rr(-14, 14), k.rr(-62, -46), k.rr(1.6, 2.6)]); k.inst(new THREE.ConeGeometry(1, 1.4, 9, 1), new THREE.MeshStandardMaterial({roughness: .95, flatShading: true}), T.flatMap(p => [0, 1, 2, 3].flatMap(q => [[p[0], (.9 + q * .75) * p[2], p[1], 0, q, 0, (1.1 - q * .24) * p[2], p[2] * .95, (1.1 - q * .24) * p[2], "#2f5f62"], [p[0], (1.08 + q * .75) * p[2], p[1], 0, q, 0, (.92 - q * .2) * p[2], p[2] * .78, (.92 - q * .2) * p[2], "#eef8ff"]])));
    for (const z of [-7, -19, -30]) { const g = new THREE.Group(); g.position.set(0, 6.3, z); k.world.add(g); const S = []; for (let i = 0; i < 46; i++) { const r = Math.sqrt(i / 46) * 1.5, a = i * 2.4; S.push([Math.cos(a) * r, -(.2 + (1.5 - r) * .8), Math.sin(a) * r, PI, 0, 0, .07, .9 + (1.5 - r) * .9, .07]); } k.inst(cr, ice, S, g); k.mesh(ringGeo(1.55, .05), k.glow("#e6f8ff"), 0, .2, 0, g).rotation.x = PI / 2; k.mesh(k.cyl(.01, .01, 2.6, 4), snow, 0, 1.5, 0, g); k.spin(g, .08); }
    k.light("#9fdcff", 1, 22, 0, 5, -7); k.light("#9fdcff", 1, 22, 0, 5, -19); k.light("#d0eeff", 1.2, 20, 0, 5, -31); k.candles(1.8, [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30], "#d6f2ff", "#ffe0ac");
    k.stands([[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.7, -33], [4.7, -33]], "#d8ecf8", F, {metalness: .6, roughness: .2}); k.stage("#eef8ff", {roughness: .2}, "#8fd8ff", true);
    // kristall toj
    const K = []; for (let i = 0; i <= 34; i++) { const t = -.35 + i / 34 * (PI + .7), l = 1.2 + 1.7 * Math.pow(Math.abs(Math.sin(i * 1.3)), 2) + (i === 17 ? 1 : 0); K.push([Math.cos(t) * (2.7 + l / 2), 2.9 + Math.sin(t) * (2.7 + l / 2), -37.4 + k.rr(-.2, .2), 0, 0, t - PI / 2, .22, l, .22]); } k.inst(new THREE.CylinderGeometry(0, 1, 1, 6), ice, K); k.mesh(ringGeo(2.65, .04, 100), k.glow("#d6f4ff"), 0, 2.9, -37.1);
    k.garland([[-2.8, .5, -36.8], [-2.9, 2, -36.8], [-2.6, 3.6, -36.8]], 130, F, .2, .3); k.garland([[2.8, .5, -36.8], [2.9, 2, -36.8], [2.6, 3.6, -36.8]], 130, F, .2, .3);
  }});

/* 12 --------------------------------------------------------------- */
add({id: "futur", sign: ["#ffffff", "#4a4f86", "#ff9fc0"], exposure: .9, name: "Kelajak", desc: "Oq to'lqinsimon portallar, burilib boruvchi tunnel", bg: "#eef0f6", fog: [26, 76],
  hemi: ["#ffffff", "#c6cbe0", .6], sun: ["#ffffff", .5], env: ["#ffffff", "#b9c0dc", "#ffe0d0"], text: {fill: "#4a4f86", glow: "", sub: "#b0658a"}, petal: "#ffd9e6", accent: "#7a80b8",
  build(k) {
    const {PI} = k, white = k.M("#fbfbff", {roughness: .35, side: THREE.DoubleSide}), F = ["#ffffff", "#ffd3e0", "#d9d6ff", "#fbeaf2"];
    this.floor = k.ground(k.tex(512, 512, (g, w) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "#dfe3f2"); q.addColorStop(.5, "#f7f8fd"); q.addColorStop(1, "#dfe3f2"); g.fillStyle = q; g.fillRect(0, 0, w, w); }, 1, 1), {roughness: .08, metalness: .1});
    k.aisle("#ffffff", {roughness: .2}, "#ff9fc0", true);
    // burama portallar
    const N = 34, C = [], G = []; const prof = (a, tw, R) => { const c = Math.cos(a), s = Math.sin(a), n = 2.7, r = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n) * (1 + .1 * Math.sin(3 * a + tw)); return [c * r * 7.6 * R, 3.4 + s * r * 4.9 * R]; };
    for (let i = 0; i < N; i++) { const z = 7.5 - i * 1.32, tw = i * .33, d = .62;
      C.push(k.mesh(k.surf(96, 3, (u, v) => { const a = u * PI * 2, out = v < .25 || v > .9 ? 1.16 : 1, zz = v < .25 ? z : v < .5 ? z : v < .9 ? z - d : z - d; const p = prof(a, tw, out); return [p[0], Math.max(-.05, p[1]), zz]; }), white));
      if (i % 2 === 0) k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 60}, (_, q) => { const a = -.75 + q / 59 * (PI + 1.5), p = prof(a, tw, .995); return new THREE.Vector3(p[0], p[1], z - d / 2); }).filter(p => p.y > .02)), 120, .025, 6), k.glow(["#ffb3cc", "#cfc8ff", "#ffdcb8"][(i / 2) % 3])); }
    const back = k.mesh(k.surf(72, 1, (u, v) => { const p = prof(u * PI * 2, 0, 1.2); return [p[0] * 1.02, p[1] * 1.02, 9 - v * 49]; }), k.M("#e6e8f6", {side: THREE.DoubleSide, roughness: .9, emissive: "#d8d4f4", emissiveIntensity: .35})); k.mesh(k.box(22, 14, .3), k.M("#f4f4fc", {emissive: "#e6dcf4", emissiveIntensity: .4}), 0, 5, -40);
    // suzib yuruvchi marvaridlar
    const S = Array.from({length: 46}, () => [k.rr(-3.6, 3.6), k.rr(4.4, 6.4), k.rr(-33, 3), k.rr(.06, .3), k.rr(0, 6)]), im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 18), k.M("#fff4fa", {roughness: .08, metalness: .35}), S.length), o = new THREE.Object3D(); im.frustumCulled = false; k.world.add(im); k.anim.push(t => { S.forEach((p, i) => { o.position.set(p[0], p[1] + Math.sin(t * .7 + p[4]) * .18, p[2]); o.scale.setScalar(p[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
    k.light("#ffd9e8", .5, 22, -3, 5, -8); k.light("#d9dcff", .5, 22, 3, 5, -22);
    const D = [[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.4, -32.6], [4.4, -32.6]]; k.inst(k.lathe([[.3, 0], [.16, .35], [.1, .8], [.14, 1.2], [.34, 1.5], [0, 1.5]], 32), white, D.map(p => [p[0], 0, p[1]])); k.ao(D.map(p => [p[0], 0, p[1]]), 1.1, .4); D.forEach(p => k.ball(p[0], 1.78, p[1], .44, 46, F, .17, .85));
    k.stage("#ffffff", {roughness: .15}, "#ff9fc0", true);
    for (let i = 0; i < 5; i++) { const m = k.mesh(new THREE.TorusGeometry(2.6 + i * .42, .09 - i * .008, 14, 120), white, i * .12 - .24, 3.3 + i * .06, -36.4 - i * .42); m.rotation.y = (i - 2) * .05; k.mesh(ringGeo(2.48 + i * .42, .018, 120), k.glow(["#ffb3cc", "#d6d0ff"][i % 2]), m.position.x, m.position.y, m.position.z + .05); }
    k.garland(Array.from({length: 10}, (_, i) => { const a = PI * .95 + i / 9 * PI * .75; return [Math.cos(a) * 2.75, 3.3 + Math.sin(a) * 2.75, -36.2]; }), 330, F, .22, .38); k.garland([[1.2, 5.75, -36.2], [2.2, 4.9, -36.2], [2.7, 3.7, -36.2]], 90, F, .2, .26);
  }});

/* 13 --------------------------------------------------------------- */
add({id: "osmonopar", name: "Osmono'par", desc: "88-qavatdagi shisha zal, pastda tungi shahar chiroqlari", sign: ["#111a30", "#ffffff", "#e6b877"], nameY: 4.9, rope: 3.6, bg: "#2a2c55", fog: [40, 150], open: 1,
  hemi: ["#cdd4ff", "#3a2c40", .6], sun: ["#ffb48a", .7, [-8, 6, -14]], env: ["#b9b6ea", "#1b1c38", "#ffc080"], text: {fill: "#ffffff", glow: "#ff9a5c", sub: "#ffe2c0"}, petal: "#ffe6d8", accent: "#3a3f7a",
  build(k) {
    const {PI} = k, steel = k.M("#2b3148", {metalness: .75, roughness: .32}), gold = k.M("#e0ae6a", {metalness: .9, roughness: .25}), F = ["#ffffff", "#ffe3d3", "#ffc2a6", "#f4d9ea"];
    k.sky([[0, "#12163a"], [.25, "#3a3570"], [.4, "#a35f8c"], [.47, "#f08f6e"], [.5, "#ffc98a"], [.56, "#5a4272"], [1, "#151734"]], (g, w, h) => { k.clouds(16, "rgba(255,160,140,.3)", .3, .47)(g, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = "#fff"; g.globalAlpha = k.rr(.15, .8); g.fillRect(k.rnd() * w, k.rnd() * h * .3, 1, 1); } g.globalAlpha = 1; });
    // shahar: derazalari yongan minoralar
    const win = (a, b) => k.tex(128, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let y = 0; y < 32; y++) for (let x = 0; x < 12; x++) if (k.rnd() < .5) { g.fillStyle = b[Math.floor(k.rnd() * b.length)]; g.globalAlpha = k.rr(.35, 1); g.fillRect(x * 10.6 + 2, y * 8 + 2, 6.6, 4.4); } g.globalAlpha = 1; });
    const T = [[], [], []], top = []; for (let i = 0; i < 170; i++) { const a = k.rnd() * PI * 2, r = k.rr(26, 88), x = Math.cos(a) * r, z = -16 + Math.sin(a) * r; if (Math.abs(x) < 15 && z > -50) continue; if (Math.abs(x) < 9 && z < -50 && i % 4) continue; const w = k.rr(4, 8), y = k.rr(-22, 1) + (i % 7 === 0 ? k.rr(6, 15) : 0) - (Math.abs(x) < 12 ? 6 : 0); T[i % 3].push([x, y - 35, z, 0, k.rnd() < .5 ? 0 : .5, 0, w, 70, w * k.rr(.7, 1.1)]); if (i % 4 === 0) top.push([x, y, z]); }
    [["#1d2346", ["#ffd794", "#ffe9c4", "#ffb86a"]], ["#262a52", ["#bfe0ff", "#ffffff", "#8fc4ff"]], ["#2c2444", ["#ffcf8a", "#ffa97a", "#fff0d0"]]].forEach((c, i) => k.inst(k.box(1, 1, 1), new THREE.MeshBasicMaterial({map: win(...c), toneMapped: false}), T[i]));
    k.inst(k.cyl(.04, .16, 6, 6), steel, top.map(p => [p[0], p[1] + 3, p[2]])); const red = k.points(top.map(p => [p[0], p[1] + 6, p[2]]), "#ff4a4a", 1.6); k.anim.push(t => { red.material.opacity = .55 + .45 * Math.sin(t * 2.4); });
    // shahar belgisi bo'lgan spiral minora
    k.mesh(k.surf(48, 60, (u, v) => { const a = u * PI * 2 + v * 2.6, r = (6.2 - v * 3.6) * (1 + .13 * Math.cos(a * 3 - v * 7.8)); return [Math.cos(a) * r, v * 62, Math.sin(a) * r]; }), new THREE.MeshBasicMaterial({map: k.tex(256, 512, (g, w, h) => { g.fillStyle = "#31386e"; g.fillRect(0, 0, w, h); for (let y = 0; y < 64; y++) { g.fillStyle = y % 2 ? "#ffdca0" : "#8fb4ff"; for (let x = 0; x < 32; x++) if (k.rnd() < .55) { g.globalAlpha = k.rr(.4, 1); g.fillRect(x * 8 + 1, y * 8 + 2, 6, 3); } } g.globalAlpha = 1; }), toneMapped: false}), -22, -42, -66);
    // pastdagi ko'chalar
    const st = k.mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({toneMapped: false, map: k.tex(1024, 1024, (g, w) => { g.fillStyle = "#12142c"; g.fillRect(0, 0, w, w); for (let i = 0; i < 17; i++) for (const v of [0, 1]) for (let q = 0; q < w; q += 5) { g.fillStyle = v ? ["#ff7a5a", "#ffb07a"][i % 2] : ["#ffe6b0", "#ffd080"][i % 2]; g.globalAlpha = k.rr(.2, 1); const c = i * 62 + 14 + v * 5; g.fillRect(i % 2 ? q : c, i % 2 ? c : q, 3, 3); } })}), 0, -46, -16); st.rotation.x = -PI / 2;
    // zal poli: qora shisha, chetlari ochiq shisha
    this.floor = k.ground(k.tex(512, 512, (g, w) => { const q = g.createLinearGradient(0, 0, w, w); q.addColorStop(0, "#2b2f4c"); q.addColorStop(1, "#20233c"); g.fillStyle = q; g.fillRect(0, 0, w, w); g.strokeStyle = "#6d6a8a"; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }, 4, 14), {roughness: .08, metalness: .35}, 11.2, 50);
    const gl = new THREE.MeshStandardMaterial({color: k.lin("#a9c4ff"), transparent: true, opacity: .16, roughness: .02, metalness: .5, side: THREE.DoubleSide, depthWrite: false}); k.inst(new THREE.PlaneGeometry(2.4, 47), gl, [[-6.8, 0, -16, -PI / 2], [6.8, 0, -16, -PI / 2]]);
    k.inst(k.box(2.4, .12, .1), steel, k.pairs(6.8, Array.from({length: 24}, (_, i) => 7 - i * 2), -.05)); k.inst(k.box(.1, .06, 50), k.glow("#ffcf94"), [[-5.6, .02, -16], [5.6, .02, -16]]);
    k.aisle("#f7f1ee", {roughness: .5}, "#ffcf94", true);
    // diagonal po'lat karkas, tepaga qayrilgan shisha devor
    const pt = v => { const a = v * PI / 2; return [8 - Math.pow(v, 2.6) * 4.6, v * 8.6]; }, seg = (s, z0, v0, z1, v1, r) => { const n = 10; return k.tube(Array.from({length: n + 1}, (_, i) => { const t = i / n, p = pt(v0 + (v1 - v0) * t); return [s * p[0], p[1], z0 + (z1 - z0) * t]; }), r, 20, 6); };
    const gA = seg(1, 0, 0, 6, 1, .09), gB = seg(1, 6, 0, 0, 1, .09); const Z = [2, -4, -10, -16, -22, -28, -34, -40]; for (const g of [gA, gB]) { k.inst(g, steel, Z.map(z => [0, 0, z])); k.inst(g, steel, Z.map(z => [0, 0, z, 0, PI, 0]).map(q => { q[2] += 6; return q; })); }
    for (const s of [-1, 1]) k.mesh(k.surf(1, 16, (u, v) => { const p = pt(v); return [s * p[0], p[1], 8 - u * 48]; }), gl); k.inst(k.box(.1, .1, 48), steel, [.33, .66, 1].flatMap(v => { const p = pt(v); return [[-p[0], p[1], -16], [p[0], p[1], -16]]; })); k.inst(k.box(.05, .05, 48), k.glow("#ffcf94"), [[-3.32, 8.5, -16], [3.32, 8.5, -16]]);
    k.inst(k.box(6.8, .12, .16), steel, Z.map(z => [0, 8.6, z])); k.mesh(new THREE.PlaneGeometry(6.8, 48), gl, 0, 8.65, -16).rotation.x = PI / 2;
    // yorug'lik tomchilari
    const D = []; for (let i = 0; i < 210; i++) { const z = 2 - i * .17, a = i * .42, r = 1.2 + .7 * Math.sin(i * .11); D.push([Math.cos(a) * r, 6.6 + Math.sin(i * .13) * .75, z]); } k.inst(k.cyl(.005, .005, 1, 3), steel, D.map(p => [p[0], (p[1] + 8.6) / 2, p[2], 0, 0, 0, 1, 8.6 - p[1], 1])); k.inst(new THREE.SphereGeometry(.055, 12, 10), k.glow("#ffe9c8"), D); k.points(D, "#ffc98a", .55, {opacity: .45});
    k.light("#ffc890", 1.1, 20, 0, 5, -5); k.light("#ffc890", 1.1, 20, 0, 5, -17); k.light("#ffd9b0", 1.3, 18, 0, 5, -30); k.light("#ff9a6a", .7, 24, 0, 3, -38);
    k.candles(1.8, [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30], "#cfd8ff"); k.stands([[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.6, -33], [4.6, -33]], "#e0ae6a", F, {metalness: .9, roughness: .25});
    k.stage("#e9e4ee", {roughness: .18}, "#ffcf94", true);
    // sahna: minora siluetidagi oltin ramkalar
    [[1.5, 6.3], [2.2, 5.3], [2.9, 4.2]].forEach(([w, h], i) => { const z = -37.3 + i * .22; k.inst(k.box(.07, h, .07), gold, [[-w, .3 + h / 2, z], [w, .3 + h / 2, z]]); k.inst(k.box(w * 2 + .07, .07, .07), gold, [[0, .3 + h, z]]); k.mesh(k.box(w * 2 - .1, .025, .025), k.glow("#ffe2b8"), 0, .24 + h, z); }); k.mesh(k.cyl(.01, .05, 1.5, 8), gold, 0, 7.35, -37.3);
    k.garland([[-3, .5, -36.6], [-3.05, 2.2, -36.6], [-2.8, 4.4, -36.6], [-2, 4.7, -36.6]], 210, F, .21, .32); k.garland([[3, .5, -36.6], [2.9, 1.2, -36.6], [2.2, .6, -36.4]], 130, F, .21, .36);
    const pl = k.points([[0, 0, 0]], "#ffffff", 1.4); k.anim.push(t => { const q = (t * .02) % 1; pl.position.set(-70 + q * 140, 30, -80); });
  }});

/* ---------- 14-25 zallar uchun yordamchilar ---------- */
const D9 = [[-2.9, -4], [2.9, -4], [-2.9, -10], [2.9, -10], [2.9, -16], [-2.9, -22], [2.9, -28], [-4.6, -33], [4.6, -33]];
const CZ = [0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30];
// mayda barg/gulbarglardan yig'ilgan bitta geometriya: fn(i) -> [x,y,z,o'lcham,yorqinlik,nx,ny,nz]
function flakes(k, n, fn) {
  const p = [], c = [], nn = [], ix = [], a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const f = fn(i), s = f[3], o = p.length / 3; q.set(f[5] + k.rr(-.6, .6), f[6] + k.rr(-.6, .6), f[7] + k.rr(-.6, .6)).normalize(); a.set(k.rr(-1, 1), k.rr(-1, 1), k.rr(-1, 1)).cross(q).normalize(); b.crossVectors(q, a);
    for (const [u, v, l] of [[-1, 0, 0], [0, -.62, .12], [1, 0, 0], [0, .62, .12]]) { p.push(f[0] + (a.x * u + b.x * v + q.x * l) * s, f[1] + (a.y * u + b.y * v + q.y * l) * s, f[2] + (a.z * u + b.z * v + q.z * l) * s); c.push(f[4], f[4], f[4]); nn.push(f[5], f[6], f[7]); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); return g;
}
const flakeMat = (o) => new THREE.MeshStandardMaterial(Object.assign({roughness: .85, vertexColors: true, side: THREE.DoubleSide}, o || {}));
const crownGeo = (k, n, s) => flakes(k, n, () => { const u = k.rr(-.75, 1), a = k.rnd() * 6.283, q = Math.sqrt(1 - u * u), r = k.rr(.82, 1.06); return [Math.cos(a) * q * r, u * r * .8, Math.sin(a) * q * r, s * k.rr(.7, 1.3), .72 + .28 * (u + .75) / 1.75, Math.cos(a) * q, u + .35, Math.sin(a) * q]; });
const racemeGeo = (k, n) => flakes(k, n, i => { const t = i / n, a = i * 2.4, r = .2 * Math.pow(1 - t, .7) * k.rr(.5, 1.1) + .015; return [Math.cos(a) * r, -t * 1.25, Math.sin(a) * r, .062 * (1 - t * .5), .74 + .26 * t, Math.cos(a), .3, Math.sin(a)]; });
// barg-gulli tojli daraxt: L = [x, z, o'lcham]
function bloomTree(k, L, trunk, cols, h, n, inner) {
  const tm = k.M(trunk, {roughness: .95}), g1 = k.tube([[0, 0, 0], [.12, h * .35, .05], [-.08, h * .7, 0], [.1, h, 0]], .13, 14, 7), br = k.tube([[0, 0, 0], [.5, .5, .1], [1.25, 1, 0]], .055, 10, 5);
  k.inst(g1, tm, L.map((p, i) => [p[0], 0, p[1], 0, i * 1.7, 0, p[2]])); k.inst(br, tm, L.flatMap((p, i) => [0, 1, 2, 3].map(q => [p[0], h * .62 * p[2], p[1], 0, i + q * 1.6, 0, p[2]])));
  const C = L.flatMap(p => Array.from({length: n}, (_, q) => { const a = q * 2.4, r = q ? k.rr(.7, 1.45) : 0, s = (q ? k.rr(.6, .95) : 1.15) * p[2]; return [p[0] + Math.cos(a) * r * p[2], (h + (q ? k.rr(-.35, .55) : .5)) * p[2], p[1] + Math.sin(a) * r * p[2], 0, k.rnd() * 6, 0, s, s * .8, s, cols[q % cols.length]]; }));
  k.inst(crownGeo(k, 230, .13), flakeMat(), C); k.inst(new THREE.SphereGeometry(.84, 12, 9), k.M(inner, {roughness: 1}), C.map(c => [c[0], c[1], c[2], 0, 0, 0, c[6], c[7] * .8, c[8]]));
}
// tog' tizmasi
function ridge(k, W, D, x, y, z, h, seed, lo, hi, line, ry) {
  const f = (a, b) => .5 + .5 * Math.sin(a * 7.1 + seed) * Math.cos(b * 3.3 + seed * 2), g = k.surf(110, 14, (u, v) => { const t = 1 - Math.abs(2 * v - 1), pk = .45 + .55 * Math.pow(Math.abs(Math.sin(u * 9.4 + seed)), 1.4) * (.6 + .4 * Math.sin(u * 23 + seed * 3)); return [(u - .5) * W, h * Math.pow(t, 1.1) * pk * (.78 + .3 * f(u * 6, v * 5)) + (t > .05 ? k.rr(-.02, .02) * h : 0), -v * D]; });
  const a = g.attributes.position, c = [], A = k.lin(lo), B = k.lin(hi), q = new THREE.Color(); for (let i = 0; i < a.count; i++) { const e = a.getY(i) / h + .07 * Math.sin(a.getX(i) * .9); q.copy(A).lerp(B, Math.min(1, Math.max(0, (e - line) * 7))); c.push(q.r, q.g, q.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); const m = k.mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide, fog: false}), x, y, z); m.rotation.y = ry || 0; return m;
}
// yumshoq bulut / tuman donalari
const puffs = (k, L, c, size, op) => k.points(L, c, size, {blending: THREE.NormalBlending, opacity: op, fog: false, toneMapped: false});
// lampochkali sim
function festoon(k, L, wire, c, s) { const B = []; L.forEach(([a, b, sag, n]) => { const P = Array.from({length: n + 1}, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; }); k.mesh(k.tube(P, .012, n * 2, 4), wire); B.push(...P.slice(1, -1).map(p => [p[0], p[1] - .08, p[2]])); }); k.flames(B, c || "#ffdca0", s || 1.2); }
const planks = (k, a, dots) => k.tex(512, 512, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(i * 64 + 1.5, 0, 61, w); for (let j = 0; j < 16; j++) { g.strokeStyle = `rgba(50,25,8,${k.rr(.05, .25)})`; g.lineWidth = k.rr(.5, 2); const x = i * 64 + k.rr(4, 60); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, 170, x - 5, 340, x, w); g.stroke(); } } }, 1, 1);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

/* 14 --------------------------------------------------------------- */
add({id: "vistariya", sign: ["#fffdfb", "#5b3f8c", "#b79be0"], nameY: 0, rope: .4, signY: 4.5, exposure: .9, name: "Vistariya tunneli", desc: "Osilib turgan binafsha gullar ostidagi oq pergola", bg: "#e6dcf2", fog: [24, 78], open: 1,
  hemi: ["#fbf6ff", "#8c9a78", .78], sun: ["#ffeed2", 1, [6, 12, 4]], env: ["#f1e9fb", "#8fa07a", "#ffe9c4"], text: {fill: "#5b3f8c", glow: "", sub: "#7a5aa8"}, petal: "#c9adf0", accent: "#8a68c4",
  build(k) {
    const white = k.M("#fffdf8", {roughness: .6}), V = ["#a583dc", "#c3a5ee", "#8f6bd0", "#dccbf7", "#b792e6"], F = ["#ffffff", "#e6d6fb", "#c3a5ee", "#f7d9ea"];
    k.sky([[0, "#8fa8e0"], [.35, "#cfd0f2"], [.5, "#fbeee4"], [1, "#b5c79a"]], k.clouds(20, "rgba(255,255,255,.7)", .14, .44));
    const gr = k.mesh(new THREE.PlaneGeometry(120, 120), k.M("#ffffff", {map: noise(k, "#7f9f5c", ["#97b670", "#6b8c4a", "#a9c482"], 5200, 22, 22, 1, 5), roughness: 1}), 0, -.04, -16); gr.rotation.x = -PI / 2;
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#d8cfc4"; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = 236 + k.rr(-10, 10); g.fillStyle = `rgb(${v},${v - 5},${v - 10})`; g.fillRect(x * 256 + (y % 2) * 128 + 4, y * 128 + 4, 248, 120); } }, 4, 14), {roughness: .75}, 11.6);
    k.aisle("#fdf9ff", {roughness: .9}, "#b79be0");
    const Z = [3, 0, -3, -6, -9, -12, -15, -18, -21, -24, -27, -30, -33], X = 4.1, A = Array.from({length: 13}, (_, i) => { const a = PI - i / 12 * PI; return [Math.cos(a) * X, 3.3 + Math.sin(a) * 3.1, 0]; });
    k.inst(k.tube(A, .075, 48, 8), white, Z.map(z => [0, 0, z])); k.inst(k.cyl(.09, .11, 3.3, 10), white, k.pairs(X, Z, 1.65)); k.inst(k.box(.4, .3, .4), white, k.pairs(X, Z, .15)); k.ao(k.pairs(X, Z), 1);
    for (const i of [1, 3, 5, 6, 7, 9, 11]) k.mesh(k.box(.06, .06, 38), white, A[i][0], A[i][1], -15);
    const R = [], L = []; for (let i = 0; i < 660; i++) { const a = PI * k.rr(.03, .97), z = k.rr(-34.5, 3.5), x = Math.cos(a) * X, y = 3.3 + Math.sin(a) * 3.1; if (z > -4.4 && Math.abs(x) < 3) continue; const s = k.rr(.75, 1.5) * (Math.abs(x) < 1.7 ? .8 : 1.1); R.push([x + k.rr(-.12, .12), y + .05, z, k.rr(-.08, .08), k.rnd() * 6, k.rr(-.08, .08), s, s * k.rr(.9, 1.4), s, V[i % 5]]); }
    k.inst(racemeGeo(k, 88), flakeMat({emissive: k.lin("#6a45b0"), emissiveIntensity: .12}), R); for (let i = 0; i < 700; i++) { const a = PI * k.rnd(); k.leaf(Math.cos(a) * (X + .1), 3.4 + Math.sin(a) * 3.15, k.rr(-34, Math.abs(Math.cos(a)) < .75 ? -4.4 : 3.5), k.rr(.16, .3), ["#7ea35c", "#94b86e", "#668c48"][i % 3]); }
    k.garland([[-X, .2, 3], [-X - .1, 1.6, 3], [-X, 3.2, 3]], 60, F, .16, .2); k.garland([[X, .2, 3], [X + .1, 1.6, 3], [X, 3.2, 3]], 60, F, .16, .2);
    for (let i = 0; i < 420; i++) { const s = i % 2 ? 1 : -1; k.bloom(s * k.rr(4.6, 6.2), k.rr(.1, .5), k.rr(-36, 4), k.rr(.13, .22), F[i % 4], 0, 1, 0); k.leaf(s * k.rr(4.6, 6.2), k.rr(0, .3), k.rr(-36, 4), k.rr(.2, .4)); }
    bloomTree(k, [[-10, 1, 1.4], [10.5, -4, 1.5], [-11, -10, 1.6], [10, -16, 1.4], [-10, -23, 1.5], [11, -29, 1.6], [-11, -37, 1.6], [6, -46, 1.8], [-5, -48, 1.8]], "#6d5a48", V.slice(0, 4), 3, 7, "#8464bd");
    k.urns(D9, "#fbf8f4", F, {roughness: .7}); k.candles(1.75, CZ, "#efe6ff"); k.stage("#fdfaff", {roughness: .5}, "#b79be0");
    k.mesh(ringGeo(2.75, .08, 100), k.M("#d9b266", {metalness: .85, roughness: .3}), 0, 3.05, -37); k.garland(Array.from({length: 14}, (_, i) => { const a = i / 13 * PI * 2; return [Math.cos(a) * 2.75, 3.05 + Math.sin(a) * 2.75, -36.9]; }), 460, F, .2, .3);
  }});

/* 15 --------------------------------------------------------------- */
add({id: "sakura", sign: ["#fff8f6", "#a3283a", "#d8785f"], nameY: 0, rope: .1, signY: 4.35, exposure: .9, name: "Sakura bog'i", desc: "Qizil darvozalar, gullagan sakuralar, pagoda va qorli tog'", bg: "#f7dfe2", fog: [34, 110], open: 1,
  hemi: ["#fff5f6", "#8f9a80", .8], sun: ["#ffe6c8", 1, [-7, 10, 5]], env: ["#fdeef0", "#8a9a80", "#ffdcb8"], text: {fill: "#a3283a", glow: "", sub: "#8a4a4a"}, petal: "#ffb9cd", accent: "#c4394a",
  build(k) {
    const red = k.M("#c8352f", {roughness: .45}), dark = k.M("#2c2528", {roughness: .6}), stone = k.M("#b9b4ac", {roughness: .95}), P = ["#ffc4d6", "#ffdbe6", "#f9a5c0", "#ffeaf0"], F = ["#ffffff", "#ffc4d6", "#f78fb0", "#ffe3ea"];
    k.sky([[0, "#7fb2de"], [.32, "#c4dcee"], [.46, "#ffdfd8"], [.5, "#fff0e4"], [1, "#c6cfa8"]], k.clouds(18, "rgba(255,255,255,.75)", .2, .44));
    // Fudzi: silliq konus
    const fz = k.surf(64, 24, (u, v) => { const a = u * PI * 2, r = 5 + 34 * Math.pow(v, 1.7) * (1 + .05 * Math.sin(a * 9)); return [Math.cos(a) * r, 27 * (1 - v), Math.sin(a) * r * .6]; }), fc = [], fp = fz.attributes.position; for (let i = 0; i < fp.count; i++) { const q = k.lin("#7f97b8").lerp(k.lin("#ffffff"), Math.min(1, Math.max(0, (fp.getY(i) / 27 - .5 + .1 * Math.sin(Math.atan2(fp.getZ(i), fp.getX(i)) * 13)) * 9))); fc.push(q.r, q.g, q.b); } fz.setAttribute("color", new THREE.Float32BufferAttribute(fc, 3)); k.mesh(fz, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide, fog: false}), 0, -1, -92);
    const gr = k.mesh(new THREE.PlaneGeometry(150, 150), k.M("#ffffff", {map: noise(k, "#8fae68", ["#a5c27c", "#7a9a54", "#ffd0de"], 4200, 26, 26, 1, 5), roughness: 1}), 0, -.05, -16); gr.rotation.x = -PI / 2;
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#e9e2d4"; g.fillRect(0, 0, w, w); g.lineWidth = 3; for (let y = 6; y < w; y += 16) { g.strokeStyle = "#d6cdba"; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * PI * 4) * 6); g.stroke(); } }, 3, 11), {roughness: .95}, 12);
    k.aisle("#fffafa", {roughness: .9}, "#c8352f");
    // qizil darvozalar
    const T = [-5.5, -15.5, -25.5]; k.inst(k.cyl(.17, .21, 5.2, 18), red, k.pairs(3.55, T, 2.6)); k.inst(k.cyl(.25, .27, .55, 18), dark, k.pairs(3.55, T, .27)); k.inst(k.box(8, .24, .26), red, T.map(z => [0, 4.35, z])); k.ao(k.pairs(3.55, T), 1.2);
    const bent = (w, h, d, up) => k.surf(24, 4, (u, v) => { const x = (u - .5) * w, a = v * PI * 2 + PI / 4; return [x, Math.pow(Math.abs(u - .5) * 2, 2.4) * up + Math.sign(Math.sin(a)) * h / 2, Math.sign(Math.cos(a)) * d / 2]; }), dbl = {roughness: .5, side: THREE.DoubleSide}; k.inst(bent(9, .26, .34, .42), k.M("#c8352f", dbl), T.map(z => [0, 5.2, z])); k.inst(bent(9.5, .16, .52, .46), k.M("#2c2528", dbl), T.map(z => [0, 5.42, z])); k.inst(k.box(.3, .62, .12), k.M("#e0ae5a", {metalness: .7, roughness: .3}), T.map(z => [0, 4.8, z]));
    // qog'oz fonuslar
    const lg = k.lathe([[.1, -.34], [.24, -.26], [.3, 0], [.24, .26], [.1, .34]], 18), LP = T.flatMap(z => [[-2.3, 3.75, z], [2.3, 3.75, z]]); k.inst(lg, new THREE.MeshStandardMaterial({color: k.lin("#fff0dc"), emissive: k.lin("#ff9a5a"), emissiveIntensity: .55, side: THREE.DoubleSide}), LP); k.inst(k.cyl(.11, .11, .06, 14), dark, LP.flatMap(p => [[p[0], p[1] - .35, p[2]], [p[0], p[1] + .35, p[2]]]));
    // tosh fonuslar
    const S = [-3, -9, -15, -21, -27].flatMap(z => [[-4.4, z], [4.4, z]]); k.inst(k.lathe([[.34, 0], [.3, .14], [.11, .2], [.11, .8], [.3, .9], [.3, 1], [.2, 1.02]], 6), stone, S.map(p => [p[0], 0, p[1]])); k.inst(k.box(.34, .3, .34), k.glow("#ffd594"), S.map(p => [p[0], 1.17, p[1]])); k.inst(k.lathe([[.5, 1.32], [.44, 1.42], [.1, 1.62], [.06, 1.76], [0, 1.8]], 6), stone, S.map(p => [p[0], 0, p[1]]));
    bloomTree(k, [[-6.6, 0, 1.2], [6.8, -2, 1.25], [-7, -6, 1.3], [7, -10, 1.15], [-7, -14, 1.2], [7.5, -18, 1.25], [-7.2, -23, 1.2], [7.2, -27, 1.2], [-7, -32, 1.25], [7.4, -36, 1.3], [-14, -3, 1.6], [15, -12, 1.7], [-15, -20, 1.7], [15, -30, 1.7], [-14, -42, 1.8]], "#4f3b36", P, 3, 8, "#f3a9c1");
    // pagoda
    const pg = new THREE.Group(); pg.position.set(15.5, 0, -47); k.world.add(pg); for (let i = 0; i < 5; i++) { const w = 5 - i * .6, y = i * 2.5; k.mesh(k.box(w, 1.7, w), i % 2 ? red : k.M("#f7efe2"), 0, y + .85, 0, pg); const rf = k.mesh(k.lathe([[w * .98, .24], [w * .82, .08], [w * .6, .4], [w * .38, .95], [0, .95]], 4), k.M("#3a3f4c", {roughness: .6, flatShading: true, side: THREE.DoubleSide}), 0, y + 1.65, 0, pg); rf.rotation.y = PI / 4; } k.mesh(k.cyl(.05, .1, 3, 8), k.M("#e0ae5a", {metalness: .8, roughness: .3}), 0, 14.2, 0, pg);
    k.stands(D9, "#3a2c2c", F, {roughness: .5}); k.candles(1.75, CZ, "#ffe9ec"); k.stage("#f3e4d2", {roughness: .6}, "#c8352f");
    k.mesh(ringGeo(2.7, .15, 100), red, 0, 3, -37); k.garland(Array.from({length: 10}, (_, i) => { const a = PI * .62 + i / 9 * PI * .95; return [Math.cos(a) * 2.7, 3 + Math.sin(a) * 2.7, -36.9]; }), 380, F, .21, .38); k.garland([[1.4, .8, -36.8], [2.3, 1.4, -36.8], [2.7, 2.6, -36.8]], 110, F, .2, .28);
  }});

/* 16 --------------------------------------------------------------- */
add({id: "opera", sign: ["#4d0f18", "#ffe9c0", "#dcae55"], nameY: 5.15, nameZ: -37.2, exposure: .92, name: "Opera teatri", desc: "Uch qavat oltin balkonlar, qizil baxmal, freskali gumbaz", bg: "#240a0e", fog: [28, 76],
  hemi: ["#ffecd2", "#5a2020", .68], sun: ["#ffe2b8", .45], env: ["#ffe6c6", "#4a1518", "#ffc878"], text: {fill: "#ffe9b8", glow: "#c8782a", sub: "#ffe3bc"}, petal: "#f0b0b0", accent: "#8a1f2c",
  build(k) {
    const gold = k.M("#dcae55", {metalness: .9, roughness: .28}), cream = k.M("#f6e8cc", {roughness: .6}), vel = k.M("#a3172a", {roughness: .85, side: THREE.DoubleSide, emissive: "#4d0610", emissiveIntensity: .35}), F = ["#d8283e", "#fff3e4", "#a3172a", "#f7c8b8", "#ffffff"];
    this.floor = k.ground(marble(k, "#f4e6d0", "#e6d0b0", "#b58a5a", 20, "#c9a259"), {roughness: .14});
    k.aisle("#a3172a", {roughness: .95}, "#dcae55");
    k.inst(k.box(.4, 11, 50), k.M("#6d1420", {roughness: .9}), [[-8.9, 5.5, -16], [8.9, 5.5, -16]]);
    // balkonlar: to'lqinli old tomon
    const Y = [4.75, 7.1, 9.2], bal = k.surf(120, 8, (u, v) => { const z = 9 - u * 50, w = Math.abs(Math.sin((z - 2) / 6 * PI)), prof = [0, .1, .2, .23, .2, .13, .1, .16, .16][Math.round(v * 8)]; return [-(6.95 - .42 * Math.pow(w, .7)) + prof * -1 + .2, v * .8, z]; }); const tb = rep(k.tex(256, 128, (g, w, h) => { g.fillStyle = "#f8ecd2"; g.fillRect(0, 0, w, h); g.fillStyle = "#d3a04a"; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 14, w, 14); g.lineWidth = 5; g.strokeStyle = "#d3a04a"; g.beginPath(); g.ellipse(w / 2, h / 2, 38, 30, 0, 0, 7); g.stroke(); star8(g, w / 2, h / 2, 20, 9); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 78, h / 2, 22, 0, 4.6); g.stroke(); g.beginPath(); g.arc(w / 2 + s * 104, h / 2, 12, 2, 7); g.stroke(); } }), 25, 1);
    const bm = k.M("#ffffff", {map: tb, roughness: .4, side: THREE.DoubleSide}); k.inst(bal, bm, Y.flatMap(y => [[0, y, 0], [0, y, -32, 0, PI, 0]]));
    k.inst(k.box(2.2, .16, 50), cream, Y.flatMap(y => [[-7.9, y, -16], [7.9, y, -16]]));
    k.flames(Y.flatMap(y => k.pairs(6.75, k.BAYS_Z.concat(k.COLS_Z), y + .35)), "#ffd48a", 1.3);
    // ustunlar va lojalar
    const PZ = k.pairs(7.2, k.COLS_Z); k.inst(fluted(k, .26, 4.3, 16), cream, PZ.map(p => [p[0], .2, p[2]])); k.inst(k.lathe([[.4, 0], [.4, .14], [.3, .22], [0, .22]], 20), gold, PZ); k.inst(k.lathe([[.24, 0], [.42, .28], [.42, .36], [0, .36]], 20), gold, PZ.map(p => [p[0], 4.4, p[2]])); k.inst(k.cyl(.11, .11, 1.6, 12), gold, [5.55, 7.9].flatMap(y => k.pairs(7.3, k.COLS_Z, y + .8)));
    const sw = k.surf(20, 14, (u, v) => { const s = u < .5 ? -1 : 1, e = Math.abs(u - .5) * 2, x = s * (2.7 - (1 - e) * 2.6 * Math.pow(1 - v, 1.5)); return [x, 2.3 - v * 2.3 + .02, Math.sin(u * 60) * .06]; }); k.inst(sw, vel, [5.5, 7.85].flatMap(y => k.sides(7.75, k.BAYS_Z, y)).concat(k.sides(8.2, k.BAYS_Z, 2.3).map(q => { q[7] = 1.05; q[6] = 1; q[8] = 1; return q; })));
    k.inst(k.archFill("round", 1.5, 2.4, 1.2), k.M("#ffe0ac", {emissive: "#ffb45a", emissiveIntensity: .3, roughness: .8}), k.sides(8.62, k.BAYS_Z)); k.inst(k.archRim("round", 1.5, 2.4, 1.2, .1, .06), gold, k.sides(8.58, k.BAYS_Z));
    // shift va freskali gumbaz
    { const s = new THREE.Shape(); s.moveTo(-9, -25); s.lineTo(9, -25); s.lineTo(9, 25); s.lineTo(-9, 25); for (const z of [-8, -24]) { const h = new THREE.Path(); h.absarc(0, -(z + 16), 5.6, 0, PI * 2, true); s.holes.push(h); } k.mesh(new THREE.ShapeGeometry(s, 48), k.M("#f3dfba", {side: THREE.DoubleSide, roughness: .9, emissive: "#6a4420", emissiveIntensity: .3}), 0, 11, -16).rotation.x = -PI / 2; }
    const fr = k.tex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#f9dfae"); q.addColorStop(.5, "#a9c6dc"); q.addColorStop(1, "#6f97c0"); g.fillStyle = q; g.fillRect(0, 0, w, h); k.clouds(26, "rgba(255,238,214,.75)", .1, .95)(g, w, h); g.strokeStyle = "#dcae55"; g.lineWidth = 9; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, h); g.stroke(); } });
    for (const z of [-8, -24]) { k.mesh(k.surf(64, 14, (u, v) => { const a = u * PI * 2, b = v * PI / 2; return [Math.cos(a) * 5.6 * Math.cos(b), 11 + 2.6 * Math.sin(b), z + Math.sin(a) * 5.6 * Math.cos(b)]; }), k.M("#ffffff", {map: fr, side: THREE.DoubleSide, roughness: .9, emissive: "#5a4a3a", emissiveIntensity: .5})); k.mesh(ringGeo(5.6, .2, 90), gold, 0, 11, z).rotation.x = PI / 2;
      const g = new THREE.Group(); g.position.set(0, 8, z); k.world.add(g); const cr = [], fl = []; [[2, 24, 0], [1.45, 18, .7], [.85, 12, 1.35]].forEach(([r, n, y]) => { k.mesh(ringGeo(r, .05, 60), gold, 0, y, 0, g).rotation.x = PI / 2; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; fl.push([Math.cos(a) * r, y + .2, Math.sin(a) * r]); for (let j = 0; j < 5; j++) cr.push([Math.cos(a) * r * (1 - j * .15), y - .14 - j * .17, Math.sin(a) * r * (1 - j * .15), 0, a, 0, 1, 1.7, 1]); } }); k.inst(new THREE.OctahedronGeometry(.06), k.M("#ffffff", {roughness: .03, metalness: .4, emissive: "#ffe0b0", emissiveIntensity: .5}), cr, g); k.mesh(k.cyl(.03, .03, 4.4, 6), gold, 0, 3, 0, g); k.flames(fl.map(p => [p[0], p[1] + 8, p[2] + z]), "#ffdca6", 1.3); }
    k.light("#ffd79a", 1, 24, 0, 6.5, -6); k.light("#ffd79a", 1, 24, 0, 6.5, -22); k.light("#ffe2b8", 1.2, 16, 0, 5, -32);
    k.stands(D9, "#dcae55", F, {metalness: .9, roughness: .28}, 1.7); k.candles(1.8, [0, -7, -13, -19, -25, -31], "#ffe6c0"); k.stage("#f6e8cc", {roughness: .3}, "#dcae55");
    // sahna pardasi
    k.mesh(k.surf(160, 10, (u, v) => [(u - .5) * 17, (1 - v) * 11, -39.2 + Math.sin(u * 150) * .16]), vel); for (const s of [-1, 1]) k.mesh(k.surf(50, 24, (u, v) => { const e = Math.pow(v < .62 ? v / .62 : 1 - (v - .62) * .55, 1.3), w = 4.6 - 2.9 * e; return [s * (7.4 - u * w), (1 - v) * 9.4, -37.7 + Math.sin(u * 46) * .13]; }), vel); k.mesh(k.surf(120, 10, (u, v) => [(u - .5) * 15, 9.7 - v * (1.1 + .9 * Math.abs(Math.sin(u * PI * 5))), -37.5 + Math.sin(u * 90) * .07 + v * .12]), vel); k.inst(k.box(1, 1, 1), gold, [[-7.5, 5, -37.4, 0, 0, 0, .7, 10, .5], [7.5, 5, -37.4, 0, 0, 0, .7, 10, .5], [0, 10, -37.4, 0, 0, 0, 15.7, .8, .6]]); k.inst(new THREE.SphereGeometry(.17, 14, 10), gold, [[-5.6, 3.6, -37.4], [5.6, 3.6, -37.4]]);
    k.garland([[-3.8, .5, -36.4], [-2.9, .9, -36.7], [-2.2, .5, -36.4]], 130, F, .22, .4); k.garland([[3.8, .5, -36.4], [2.9, .9, -36.7], [2.2, .5, -36.4]], 130, F, .22, .4);
  }});

/* 17 --------------------------------------------------------------- */
add({id: "riyod", sign: ["#fff6e8", "#1f6a5c", "#cf9a4a"], nameY: 0, rope: .1, signY: 4.4, exposure: .9, name: "Marokash riyodi", desc: "Taqa shaklidagi arklar, moviy hovuzlar, mis fonuslar", bg: "#e8a98a", fog: [32, 90], open: 1,
  hemi: ["#ffe6d4", "#a8705a", .75], sun: ["#ffc890", .9, [-8, 8, 2]], env: ["#ffdcc4", "#7a4a44", "#ffc070"], text: {fill: "#fff3dc", glow: "#b0552c", sub: "#ffe3b8"}, petal: "#ff9f9a", accent: "#c4684a",
  build(k) {
    const pink = k.M("#e9a98c", {roughness: .9, map: noise(k, "#f6e4da", ["#ffffff", "#ecd0c2", "#fff2ea"], 1400, 2, 2, 4, 26)}), cream = k.M("#fff1de", {roughness: .7}), brass = k.M("#cf9a4a", {metalness: .85, roughness: .32}), F = ["#e84a6a", "#ff9a5a", "#ffffff", "#ffc4b0", "#d8305a"];
    k.sky([[0, "#3f5a9c"], [.28, "#8f86b8"], [.42, "#f0a58e"], [.5, "#ffd9a4"], [1, "#d89a78"]], k.clouds(12, "rgba(255,200,170,.4)", .28, .46));
    const zel = girih(k, "#1f7a6c", "#fff3dc", "#2f9e94", "#e0a040", 3, 1), zf = girih(k, "#fff3e0", "#cf9a6a", "#2f9e94", "#d9704a", 7, 22);
    this.floor = k.ground(zf, {roughness: .3}, 17);
    k.aisle("#fff6ea", {roughness: .9}, "#cf9a4a");
    // ikki qavatli arkada
    k.inst(k.archWall(6, 5.7, .6, "horse", 1.75, 2.5, 2), pink, k.sides(8.4, k.BAYS_Z)); k.inst(k.archRim("horse", 1.75, 2.5, 2, .22, .08), cream, k.sides(7.78, k.BAYS_Z)); k.inst(k.archFill("horse", 1.75, 2.5, 2), k.M("#7a3f38", {roughness: 1, emissive: "#e08040", emissiveIntensity: .28}), k.sides(9.6, k.BAYS_Z)); k.inst(k.box(1, 1, 1), k.M("#ffffff", {map: zel, roughness: .3}), k.pairs(7.92, k.COLS_Z, .8).map(p => [...p, 0, 0, 0, .3, 1.6, 2.4]));
    k.inst(k.archWall(3, 3.6, .5, "horse", .8, 1.35, 1), pink, k.sides(8.4, [6.5, 3.5, .5, -2.5, -5.5, -8.5, -11.5, -14.5, -17.5, -20.5, -23.5, -26.5, -29.5, -32.5, -35.5, -38.5], 5.95)); k.inst(k.archRim("horse", .8, 1.35, 1, .1, .06), cream, k.sides(7.88, [6.5, 3.5, .5, -2.5, -5.5, -8.5, -11.5, -14.5, -17.5, -20.5, -23.5, -26.5, -29.5, -32.5, -35.5, -38.5], 5.95));
    k.inst(k.box(1.3, .28, 50), cream, [[-7.95, 5.8, -16], [7.95, 5.8, -16], [-8, 9.65, -16], [8, 9.65, -16]]); k.inst(k.cyl(.02, .02, .8, 5), brass, k.pairs(7.4, Array.from({length: 96}, (_, i) => 8 - i * .5), 6.3)); k.inst(k.box(.07, .07, 48), brass, [[-7.4, 6.72, -16], [7.4, 6.72, -16]]); k.inst(k.box(.5, .7, .5), cream, k.pairs(8.1, Array.from({length: 33}, (_, i) => 8 - i * 1.5), 10.1));
    k.mesh(k.box(18, 10, .5), pink, 0, 5, -40); k.mesh(k.archWall(13, 9, .8, "horse", 3, 2.9, 3), k.M("#ffffff", {map: girih(k, "#1f7a6c", "#fff3dc", "#2f9e94", "#d9704a", 8, 5.5), roughness: .35}), 0, 0, -39); k.mesh(k.archRim("horse", 3, 2.9, 3, .3, .16), cream, 0, 0, -38.2); k.mesh(k.archFill("horse", 3, 2.9, 3), k.M("#c4604a", {roughness: .9, emissive: "#e07038", emissiveIntensity: .35}), 0, 0, -38.9);
    // hovuzlar
    const wt = k.M("#1fa3a4", {roughness: .05, metalness: .3, emissive: "#0c6a70", emissiveIntensity: .35}), PZ = [-3, -15, -27]; k.inst(k.box(1.55, .1, 9.6), cream, k.pairs(2.95, PZ, .06)); k.inst(k.box(1.2, .1, 9.2), wt, k.pairs(2.95, PZ, .085)); for (let i = 0; i < 230; i++) { const z = PZ[i % 3] + k.rr(-4.4, 4.4), s = i % 2 ? 1 : -1; k.bloom(s * k.rr(2.42, 3.48), .15, z, k.rr(.09, .17), F[i % 5]); } k.flames(PZ.flatMap(z => [-3, -1, 1, 3].flatMap(d => [[-2.95, .24, z + d], [2.95, .24, z + d]])), "#ffd08a", 1.3);
    // mis fonuslar
    const lg = k.lathe([[0, -.42], [.06, -.36], [.24, -.16], [.27, .04], [.16, .26], [.07, .36], [.04, .5]], 8), LP = []; for (const z of [1, -5, -11, -17, -23, -29]) LP.push([-4.6, 4.7, z], [-2.3, 4.2, z - 2], [2.3, 4.4, z - 1], [4.6, 4.9, z - 2.5]); k.inst(lg, new THREE.MeshStandardMaterial({color: k.lin("#ffb45a"), emissive: k.lin("#ff8f2a"), emissiveIntensity: 1, flatShading: true}), LP); k.inst(new THREE.TorusGeometry(.265, .02, 6, 8), brass, LP.map(p => [p[0], p[1] + .03, p[2], PI / 2])); k.inst(k.cyl(.008, .008, 1, 4), brass, LP.map(p => [p[0], (p[1] + 7.6) / 2 + .2, p[2], 0, 0, 0, 1, 7.4 - p[1], 1])); k.points(LP, "#ff9f4a", 2, {opacity: .4}); for (const z of [1, -5, -11, -17, -23, -29]) k.mesh(k.tube([[-7.4, 8.4, z], [0, 7.3, z - 1], [7.4, 8.4, z]], .015, 20, 4), brass);
    // apelsin daraxtlari
    const OT = k.pairs(6.2, [-4, -10, -16, -22, -28, -34]).map(p => [p[0], p[2]]); k.inst(k.lathe([[0, 0], [.34, 0], [.46, .6], [.5, .72], [0, .7]], 8), k.M("#2f9e94", {roughness: .3, flatShading: true}), OT.map(p => [p[0], 0, p[1]])); k.inst(k.cyl(.05, .07, 1.4, 8), k.M("#6a4a34"), OT.map(p => [p[0], 1.35, p[1]])); k.inst(crownGeo(k, 320, .13), flakeMat(), OT.map((p, i) => [p[0], 2.5, p[1], 0, i, 0, .8, .85, .8, ["#4f8a4a", "#659c50"][i % 2]])); k.inst(new THREE.SphereGeometry(.68, 12, 10), k.M("#33633a", {roughness: 1}), OT.map(p => [p[0], 2.5, p[1]])); k.inst(new THREE.SphereGeometry(.085, 10, 8), k.M("#ff8a1f", {roughness: .5, emissive: "#a04000", emissiveIntensity: .3}), OT.flatMap(p => Array.from({length: 11}, (_, i) => { const u = 1 - 2 * (i + .5) / 11, a = i * 2.4, q = Math.sqrt(1 - u * u); return [p[0] + Math.cos(a) * q * .8, 2.5 + u * .7, p[1] + Math.sin(a) * q * .8]; })));
    k.light("#ffb060", 1, 20, 0, 4.4, -6); k.light("#ffb060", 1, 20, 0, 4.4, -18); k.light("#ffc890", 1.2, 16, 0, 4.4, -31.5); k.candles(1.75, CZ, "#ffe0c4"); k.stage("#fff1de", {roughness: .5}, "#cf9a4a");
    k.garland([[-3, .4, -37.2], [-3.35, 2.4, -37.2], [-3.3, 4.4, -37.2]], 190, F, .22, .36); k.garland([[3, .4, -37.2], [3.35, 2.4, -37.2], [3.3, 4.4, -37.2]], 190, F, .22, .36); k.urns([[-4.6, -33], [4.6, -33]], "#2f9e94", F, {roughness: .3});
  }});

/* 18 --------------------------------------------------------------- */
add({id: "suvosti", sign: ["#06304f", "#eafcff", "#7fe0ea"], nameY: 0, rope: 1.4, signY: 4.6, exposure: .95, name: "Suv osti saroyi", desc: "Shisha tunnel, marjonlar, baliqlar galasi va meduzalar", bg: "#0a4a72", fog: [18, 70], open: 1,
  hemi: ["#c4f2ff", "#0e3a5a", .75], sun: ["#bdf0ff", .7, [2, 12, 2]], env: ["#9fe6f7", "#0a3a5c", "#ffe0b0"], text: {fill: "#f2feff", glow: "#2fc4e0", sub: "#c9f5ff"}, petal: "#c9f4ff", accent: "#1f8fb0",
  build(k) {
    const pearl = k.M("#f2fbff", {roughness: .2, metalness: .15}), rib = k.M("#d9e9ef", {metalness: .7, roughness: .25}), F = ["#ffffff", "#ffd0c4", "#bfeef5", "#ff9f94"];
    k.sky([[0, "#7fe4f2"], [.18, "#2fa9cc"], [.36, "#11689a"], [.5, "#0a4a72"], [1, "#06304f"]]);
    const sand = k.mesh(new THREE.PlaneGeometry(120, 120, 40, 40), k.M("#c9b88e", {roughness: 1, map: noise(k, "#ffffff", ["#e6dcc4", "#cfc4a8", "#ffffff"], 3000, 20, 20, 1, 4)}), 0, -.5, -16); sand.rotation.x = -PI / 2; { const a = sand.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) > 7.5) a.setZ(i, k.rr(0, 1.1)); sand.geometry.computeVertexNormals(); }
    this.floor = k.ground(marble(k, "#eafaff", "#cdeaf4", "#7fc0d4", 20, "#ffffff"), {roughness: .08, metalness: .15}, 12.6); k.aisle("#f7fdff", {roughness: .4}, "#5fe0ef", true); k.mesh(k.box(12.8, .5, 50), k.M("#0c3f60"), 0, -.27, -16);
    // shisha tunnel
    const Z = Array.from({length: 17}, (_, i) => 8 - i * 3); k.inst(new THREE.TorusGeometry(6.4, .1, 10, 64, PI), rib, Z.map(z => [0, 0, z, 0, 0, 0, 1, 1.08, 1])); k.inst(new THREE.TorusGeometry(6.28, .025, 6, 64, PI), k.glow("#a9f4ff"), Z.map(z => [0, 0, z, 0, 0, 0, 1, 1.08, 1])); k.inst(k.box(.07, .07, 50), rib, [.25, .5, .75].map(t => [Math.cos(t * PI) * 6.4, Math.sin(t * PI) * 6.9, -16]));
    k.mesh(k.surf(36, 1, (u, v) => [Math.cos(u * PI) * 6.42, Math.sin(u * PI) * 6.92, 9 - v * 50]), new THREE.MeshStandardMaterial({color: k.lin("#aef0ff"), transparent: true, opacity: .1, roughness: .02, metalness: .5, side: THREE.DoubleSide, depthWrite: false}));
    // quyosh nurlari
    const rt = k.tex(64, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "rgba(220,255,255,.55)"); q.addColorStop(1, "rgba(220,255,255,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(24, 0); g.lineTo(40, 0); g.lineTo(64, h); g.lineTo(0, h); g.fill(); }), rm = new THREE.MeshBasicMaterial({map: rt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: .5, fog: false}); k.inst(new THREE.PlaneGeometry(4, 20), rm, Array.from({length: 22}, (_, i) => [k.rr(-24, 24), 9, k.rr(-60, -8), 0, k.rr(-.4, .4), k.rr(-.25, .25), k.rr(.7, 1.6), 1, 1])); k.anim.push(t => { rm.opacity = .4 + .14 * Math.sin(t * .7); });
    // marjonlar
    const cc = ["#ff7f7a", "#ff9f5a", "#e85a9a", "#ffd06a", "#b07ae8", "#5fd0c0"], br = [], fan = [], bl = []; for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, x = s * k.rr(7.6, 17), z = k.rr(-50, 6), c = cc[i % 6]; if (i % 3 === 0) for (let j = 0; j < 11; j++) br.push([x + k.rr(-.5, .5), -.2, z + k.rr(-.5, .5), k.rr(-.55, .55), k.rnd() * 6, k.rr(-.55, .55), k.rr(.8, 1.2), k.rr(1.1, 2.8), k.rr(.8, 1.2), c]); else if (i % 3 === 1) fan.push([x, -.2, z, 0, k.rr(-.7, .7) + (s > 0 ? -.8 : .8), 0, k.rr(1.2, 2.4), undefined, undefined, c]); else bl.push([x, .1, z, 0, 0, 0, k.rr(.5, 1.3), k.rr(.4, .9), k.rr(.5, 1.3), c]); }
    k.inst(k.lathe([[.13, 0], [.1, .4], [.11, .8], [.06, 1], [0, 1.02]], 7), new THREE.MeshStandardMaterial({roughness: .7}), br); k.inst(new THREE.PlaneGeometry(1.4, 1.4).translate(0, .7, 0), new THREE.MeshStandardMaterial({side: THREE.DoubleSide, transparent: true, alphaTest: .4, roughness: .8, map: k.tex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = "#fff"; g.lineCap = "round"; const b = (x, y, a, l, t) => { if (l < 9) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); b(X, Y, a - .36, l * .8, t * .75); b(X, Y, a + .36, l * .8, t * .75); }; b(128, 254, -PI / 2, 52, 12); })}), fan); k.inst(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({roughness: .9, flatShading: true}), bl);
    const kelp = k.surf(2, 20, (u, v) => [(u - .5) * .34 * (1 - v * .7) + Math.sin(v * 7) * .25, v * 6, Math.cos(v * 5) * .2]); k.inst(kelp, new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: .8}), Array.from({length: 90}, (_, i) => [(i % 2 ? 1 : -1) * k.rr(8, 20), -.4, k.rr(-52, 6), 0, k.rnd() * 6, 0, k.rr(.7, 1.3), k.rr(.5, 1.3), 1, ["#3f9a6a", "#5fb06a", "#2f7f6a"][i % 3]]));
    // baliqlar
    const fg = k.surf(10, 12, (u, v) => { const a = u * PI * 2, r = v < .78 ? Math.sin(v / .78 * PI * .94 + .06) : .12 + (v - .78) * 3.6, x = v < .78 ? .3 : .03; return [Math.cos(a) * r * .16 * x / .3, Math.sin(a) * r * .34, (v - .5) * 1.3]; }), FS = Array.from({length: 150}, (_, i) => ({c: i % 5, a: k.rnd() * 6.3, r: k.rr(0, 4.5), y: k.rr(1, 8), s: k.rr(.45, 1), w: k.rr(-.4, .4)})), fi = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({roughness: .35, metalness: .2, side: THREE.DoubleSide}), 150), o = new THREE.Object3D(); fi.frustumCulled = false; FS.forEach((f, i) => fi.setColorAt(i, k.lin(["#ffb02f", "#ff6f4a", "#7fd8ff", "#fff0b0", "#c08aff"][f.c]))); k.world.add(fi);
    k.anim.push(t => { FS.forEach((f, i) => { const d = f.c % 2 ? 1 : -1, sd = f.c % 3 === 2 ? 0 : (f.c % 3 ? 1 : -1), q = (((f.c * .21 + f.a * .15 + t * .011 * (1 + f.c * .15)) % 1) + 1) % 1, z = d > 0 ? -58 + q * 72 : 14 - q * 72, w = Math.sin(t * .5 + f.a) * .5; // gala: ikki yonda va tepada, tunnelni kesib o'tmaydi
      if (sd) o.position.set(sd * (8.4 + f.r + w * .5), f.y + w, z); else o.position.set(-5 + f.r * 2.4 + w, 9.6 + f.y * .35, z); o.rotation.set(0, (d > 0 ? PI : 0) + Math.sin(t * 5 + f.a) * .14, 0); o.scale.setScalar(f.s); o.updateMatrix(); fi.setMatrixAt(i, o.matrix); }); fi.instanceMatrix.needsUpdate = true; });
    // meduzalar
    const J = Array.from({length: 16}, (_, i) => [(i % 2 ? 1 : -1) * k.rr(7.8, 13), k.rr(3, 8.5), k.rr(-40, 0), k.rr(0, 6), k.rr(.5, 1)]).concat([[-3, 8.4, -14, 1, .8], [3, 8.8, -24, 3, 1]]), jg = k.lathe([[0, .5], [.3, .46], [.52, .26], [.6, 0], [.5, .04], [.3, .12]], 20), jt = k.surf(1, 14, (u, v) => [(u - .5) * .07 + Math.sin(v * 9) * .07, -v * 1.7, Math.cos(v * 7) * .06]), jm = new THREE.MeshStandardMaterial({color: k.lin("#ffc4ea"), emissive: k.lin("#d86ad0"), emissiveIntensity: .6, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false}); J.forEach(p => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(p[4]); k.world.add(g); k.mesh(jg, jm, 0, 0, 0, g); k.inst(jt, jm, Array.from({length: 9}, (_, i) => [Math.cos(i * .7) * .34, .05, Math.sin(i * .7) * .34, 0, i, 0]), g); k.anim.push(t => { g.position.y = p[1] + Math.sin(t * .6 + p[3]) * .6; const q = 1 + .08 * Math.sin(t * 2 + p[3]); g.scale.set(p[4] * q, p[4] / q, p[4] * q); }); });
    const bb = k.points(Array.from({length: 260}, () => [k.rr(-16, 16), k.rr(0, 12), k.rr(-46, 6)]).filter(p => Math.hypot(p[0], p[1]) > 6.8), "#dffaff", .22, {opacity: .8}), ba = bb.geometry.attributes.position, b0 = ba.array.slice(); k.anim.push(t => { for (let i = 0; i < ba.count; i++) { const y = (b0[i * 3 + 1] + t * .5) % 12, x = b0[i * 3]; ba.setY(i, Math.abs(x) < 6.8 ? 6.9 + y * .4 : y); } ba.needsUpdate = true; });
    k.light("#bff4ff", .9, 22, 0, 5, -6); k.light("#bff4ff", .9, 22, 0, 5, -18); k.light("#fff0d8", 1.2, 16, 0, 4.6, -31.5); k.inst(k.lathe([[.32, 0], [.14, .3], [.1, .9], [.2, 1.3], [.36, 1.5], [0, 1.5]], 24), pearl, D9.map(p => [p[0], 0, p[1]])); D9.forEach(p => k.ball(p[0], 1.78, p[1], .44, 46, F, .17, .85)); k.candles(1.75, CZ, "#d6f7ff"); k.stage("#f2fbff", {roughness: .15}, "#7fe9f5", true);
    // chig'anoq sahna orqasi
    k.mesh(k.surf(120, 24, (u, v) => { const a = PI * (-.06 + u * 1.12), r = 4.7 * v * (1 + .035 * Math.cos(u * PI * 2 * 11)); return [Math.cos(a) * r, .9 + Math.sin(a) * r, -37.9 + v * v * .9 + Math.cos(u * PI * 22) * .14 * v]; }), k.M("#ffe3dc", {roughness: .25, metalness: .2, side: THREE.DoubleSide, emissive: "#ff9f9a", emissiveIntensity: .16})); k.inst(new THREE.SphereGeometry(1, 20, 14), pearl, Array.from({length: 23}, (_, i) => { const a = PI * (-.04 + i / 22 * 1.08); return [Math.cos(a) * 4.85, .9 + Math.sin(a) * 4.85, -36.9, 0, 0, 0, i % 2 ? .13 : .2]; })); k.garland([[-3.6, .5, -36.5], [-2.9, .9, -36.8], [-2.3, .5, -36.4]], 100, F, .2, .36); k.garland([[3.6, .5, -36.5], [2.9, .9, -36.8], [2.3, .5, -36.4]], 100, F, .2, .36);
  }});

/* 19 --------------------------------------------------------------- */
add({id: "koinot", sign: ["#120f30", "#ffffff", "#9f8aff"], nameY: 7.25, nameZ: -37, rope: .1, signY: 4.4, name: "Koinot", desc: "Yulduzlar orasidagi yo'lak, sayyoralar va tumanlik", bg: "#0b0920", fog: [40, 150], open: 1,
  hemi: ["#cfc8ff", "#2a1f58", .6], sun: ["#ffe6d0", .95, [-7, 7, 2]], env: ["#a9a0ff", "#150f38", "#ffb0d8"], text: {fill: "#ffffff", glow: "#a07aff", sub: "#e0d6ff"}, petal: "#d9ccff", accent: "#5a45b0",
  build(k) {
    const hull = k.M("#ece9fb", {roughness: .25, metalness: .35}), dark = k.M("#201b46", {roughness: .3, metalness: .5}), F = ["#ffffff", "#d3c4ff", "#ffc4e6", "#a9c4ff"];
    k.sky([[0, "#070514"], [.5, "#130e34"], [1, "#070514"]], (g, w, h) => { g.globalCompositeOperation = "lighter"; for (const [c, n, y0] of [["150,70,220", 60, .42], ["240,90,170", 46, .46], ["60,120,240", 56, .38], ["255,170,120", 18, .47]]) for (let i = 0; i < n; i++) { const x = k.rnd() * w, y = h * (y0 + .11 * Math.sin(x / w * PI * 4) + k.rr(-.08, .08)), r = k.rr(30, 95), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},.16)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = "source-over"; for (let i = 0; i < 2600; i++) { g.fillStyle = ["#ffffff", "#ffe6c4", "#c4d6ff"][i % 3]; g.globalAlpha = k.rr(.2, 1); const s = k.rnd() < .04 ? 2 : 1; g.fillRect(k.rnd() * w, k.rnd() * h, s, s); } g.globalAlpha = 1; });
    k.points(Array.from({length: 240}, () => { const a = k.rnd() * 6.3, u = k.rr(-.6, 1), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q * 85, u * 85, -16 + Math.sin(a) * q * 85]; }), "#ffffff", 1.5);
    // sayyoralar
    const planet = (r, x, y, z, cols, sp) => { const m = k.mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({roughness: .9, fog: false, map: k.tex(512, 256, (g, w, h) => { for (let y = 0; y < h; y += 3) { g.fillStyle = cols[Math.floor((Math.sin(y * .09) + Math.sin(y * .031 + 2) + 2) / 4 * cols.length * .99)]; g.globalAlpha = k.rr(.75, 1); g.fillRect(0, y, w, 3.5); } g.globalAlpha = .3; for (let i = 0; i < 60; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(k.rnd() * w, k.rnd() * h, k.rr(10, 50), k.rr(2, 7), 0, 0, 7); g.fill(); } g.globalAlpha = 1; })}), x, y, z); k.anim.push(t => { m.rotation.y = t * sp; }); return m; };
    planet(12, 27, 17, -70, ["#f0c89a", "#d99a6a", "#fbe4c0", "#c47a5a"], .03); const rg = new THREE.RingGeometry(15, 24, 120, 1), ru = rg.attributes.uv, rp = rg.attributes.position; for (let i = 0; i < ru.count; i++) ru.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 15) / 9, .5); const sr = k.mesh(rg, new THREE.MeshBasicMaterial({side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, map: k.tex(256, 4, (g, w) => { for (let x = 0; x < w; x++) { g.fillStyle = `rgba(${240 - (x % 30)},${205 - (x % 22)},${165},${Math.max(0, .3 + .5 * Math.sin(x * .17) * Math.sin(x * .05 + 1))})`; g.fillRect(x, 0, 1, 4); } })}), 27, 17, -70); sr.rotation.set(-1.15, .35, 0);
    planet(5, -30, 20, -52, ["#6aa4ff", "#8fd0ff", "#4a6fe0", "#dff2ff"], .06); planet(2.4, -17, 10.5, -44, ["#d6d0e0", "#a9a2bc", "#f0ecf6"], .05); planet(3, 25, 5, -14, ["#ff9fc4", "#d86aa8", "#ffd0e4"], .05);
    // yo'lak: olti burchak plitalar
    this.floor = k.mesh(new THREE.PlaneGeometry(13.4, 46), new THREE.MeshBasicMaterial({visible: false}), 0, 0, -14); this.floor.rotation.x = -PI / 2;
    const hx = []; for (let j = 0; j < 27; j++) for (let i = -3; i <= 3; i++) { const x = i * 1.78 + (j % 2 ? .89 : 0), z = 6 - j * 1.54; if (Math.abs(x) > 5.9) continue; hx.push([x, -.12, z]); } k.inst(k.cyl(.98, .9, .24, 6), k.M("#3a3278", {roughness: .16, metalness: .45}), hx.map((p, i) => [...p, 0, 0, 0, 1])); const he = []; hx.forEach((p, i) => { if ((i * 7) % 5 === 0) he.push([p[0], .008, p[2], -PI / 2, 0, PI / 6]); }); k.inst(new THREE.RingGeometry(.84, .9, 6), k.glow("#a08aff", {side: THREE.DoubleSide}), he);
    k.aisle("#f3f0ff", {roughness: .25, emissive: "#5a48b0", emissiveIntensity: .2}, "#c4a9ff", true);
    // aylanuvchi halqalar
    [1, -5, -11, -17, -23, -29].forEach((z, i) => { const g = new THREE.Group(); g.position.set(0, 2.9, z); k.world.add(g); k.mesh(ringGeo(5.1, .13, 120), hull, 0, 0, 0, g); k.mesh(ringGeo(4.93, .03, 120), k.glow(["#b59aff", "#ff9fd8", "#8fc4ff"][i % 3]), 0, 0, 0, g); k.inst(k.box(.55, .34, .42), dark, Array.from({length: 12}, (_, q) => [Math.cos(q * PI / 6) * 5.18, Math.sin(q * PI / 6) * 5.18, 0, 0, 0, q * PI / 6]), g); k.anim.push(t => { g.rotation.z = t * .06 * (i % 2 ? 1 : -1); }); });
    // meteorlar
    const as = Array.from({length: 90}, (_, i) => [(i % 2 ? 1 : -1) * k.rr(8, 26), k.rr(-7, 9), k.rr(-56, 6), k.rnd() * 6, k.rnd() * 6, 0, k.rr(.12, .75), k.rr(.12, .6), k.rr(.12, .7), ["#8a7fb8", "#6d6498", "#a99fd0"][i % 3]]); k.inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({roughness: .95, flatShading: true}), as);
    const cm = k.points(Array.from({length: 26}, (_, i) => [-i * .7, i * .3, 0]), "#d6e6ff", 1.3, {opacity: .5}); k.anim.push(t => { const q = (t * .07) % 1; cm.position.set(-40 + q * 100, 32 - q * 20, -62); });
    k.light("#c4a9ff", 1, 20, 0, 5, -5); k.light("#ff9fd8", .8, 20, 0, 5, -17); k.light("#fff0ff", 1.3, 17, 0, 5, -31); k.stands(D9, "#d6ccff", F, {metalness: .8, roughness: .2}); k.candles(1.75, CZ, "#dcd0ff", "#ffd0f0"); k.stage("#f3f0ff", {roughness: .15}, "#c4a9ff", true);
    const bh = new THREE.Group(); bh.position.set(0, 3.2, -37.4); k.world.add(bh); [2.6, 2.85, 3.15, 3.5].forEach((r, i) => { const m = k.mesh(ringGeo(r, [.09, .03, .05, .02][i], 120), i % 2 ? k.glow(["", "#ff9fd8", "", "#8fc4ff"][i]) : hull, 0, 0, -i * .12, bh); k.anim.push(t => { m.rotation.y = Math.sin(t * .35 + i) * .14; }); }); k.garland(Array.from({length: 9}, (_, i) => { const a = PI * .9 + i / 8 * PI * .72; return [Math.cos(a) * 2.7, 3.2 + Math.sin(a) * 2.7, -37]; }), 260, F, .2, .34);
  }});

/* 20 --------------------------------------------------------------- */
add({id: "bulut", pano: {src: "panorama/bulut.jpg", eye: 3.3, z: 4, wall: 11, top: 13, front: -8, back: 13, k: .17, min: -2.4, fx: 3.5, fz: [1.4, -.6, -2.6], fs: .6, tz: -4.2, cs: 1.1, couple: -5.4, stage: .95, name: 6.4}, sign: ["#fffaf6", "#a8607a", "#e0b068"], nameY: 0, rope: .1, signY: 4.4, exposure: .9, name: "Bulutlar ustida", desc: "Osmondagi marmar yo'lak, uchar orollar va oltin darvoza", bg: "#ffd9d0", fog: [40, 130], open: 1,
  hemi: ["#fff4f2", "#e0b8c8", .8], sun: ["#ffdcb0", .95, [-7, 7, -9]], env: ["#fff0ee", "#e6bccb", "#ffdca4"], text: {fill: "#a8607a", glow: "", sub: "#a87a4a"}, petal: "#ffffff", accent: "#f0a8a8",
  build(k) {
    const gold = k.M("#e0b068", {metalness: .9, roughness: .24}), white = k.M("#fffaf6", {roughness: .4}), F = ["#ffffff", "#ffd6dc", "#ffe9d0", "#ffb8c6"];
    k.sky([[0, "#6fa0e0"], [.22, "#a9bcec"], [.38, "#f3bcd0"], [.48, "#ffd9b0"], [.52, "#ffe9d0"], [.7, "#f7c4cc"], [1, "#d9a4c4"]], (g, w, h) => { k.clouds(34, "rgba(255,245,240,.6)", .24, .8)(g, w, h); });
    k.mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({color: "#fff6da", fog: false, toneMapped: false}), 0, 9, -105); k.points([[0, 9, -103]], "#ffdca0", 75, {opacity: .8});
    // bulutlar dengizi
    const cloud = (x, y, z, s, n) => Array.from({length: n || 9}, () => [x + k.rr(-1.5, 1.5) * s, y + k.rr(-.28, .38) * s, z + k.rr(-1, 1) * s]), A = [], B = []; for (let i = 0; i < 85; i++) { const a = k.rnd() * 6.3, r = k.rr(9, 70); let x = Math.cos(a) * r, z = -16 + Math.sin(a) * r; if (Math.abs(x) < 8 && z > -42) x = (x < 0 ? -1 : 1) * k.rr(8.5, 15); (i % 3 ? A : B).push(...cloud(x, k.rr(-4.5, -2.2), z, k.rr(2.2, 5))); } puffs(k, A, "#fff6f2", 7.5, .5); puffs(k, B, "#ffc9cf", 8.5, .4); puffs(k, Array.from({length: 11}, () => { const s = k.rnd() < .5 ? -1 : 1; return cloud(s * k.rr(13, 34), k.rr(4, 17), k.rr(-60, -10), k.rr(1.6, 3), 10); }).flat(), "#ffffff", 5.5, .45); puffs(k, k.pairs(7.6, Array.from({length: 26}, (_, i) => 7 - i * 1.8), -.9), "#ffffff", 3.4, .6);
    // marmar yo'lak
    this.floor = k.ground(marble(k, "#fffaf6", "#f7e6e2", "#dcae9a", 18, "#eac9a0"), {roughness: .12}, 11.4, 46); this.floor.position.z = -15.5; k.mesh(k.box(11.4, .5, 46), white, 0, -.27, -15.5); k.inst(k.box(.09, .1, 46), gold, [[-5.7, .01, -15.5], [5.7, .01, -15.5]]); k.aisle("#ffffff", {roughness: .8}, "#e0b068");
    // juft ustunlar va oltin arklar
    const PZ = [1, -5, -11, -17, -23, -29], P = PZ.flatMap(z => [[-5.2, 0, z], [5.2, 0, z], [-4.4, 0, z], [4.4, 0, z]]); k.inst(fluted(k, .2, 3.8, 14), white, P.map(p => [p[0], .3, p[2]])); k.inst(k.lathe([[.34, 0], [.34, .14], [.25, .3], [0, .3]], 20), gold, P); k.inst(k.lathe([[.18, 0], [.34, .26], [.34, .34], [0, .34]], 20), gold, P.map(p => [p[0], 4.05, p[2]])); k.inst(k.box(1.4, .2, .7), white, k.pairs(4.8, PZ, 4.48)); k.inst(new THREE.TorusGeometry(4.8, .09, 10, 70, PI), white, PZ.map(z => [0, 4.55, z, 0, 0, 0, 1, .62, 1])); k.inst(new THREE.TorusGeometry(4.6, .03, 8, 70, PI), gold, PZ.map(z => [0, 4.55, z, 0, 0, 0, 1, .62, 1]));
    PZ.forEach(z => { for (const s of [-1, 1]) k.garland([[s * 5.2, 4.7, z], [s * 4.4, 5.4, z], [s * 3.2, 6.7, z]], 60, F, .18, .26); });
    // uchar orollar
    [[-14, 3, -12, 1.1], [15, 5, -22, 1.4], [-16, 7, -34, 1.6], [13, 1.5, -5, .9], [18, 9, -46, 1.8]].forEach(([x, y, z, s], i) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); k.world.add(g); const rk = k.mesh(k.surf(20, 8, (u, v) => { const a = u * PI * 2, r = 2.3 * Math.pow(1 - v, .7) * (1 + .14 * Math.sin(a * 5 + v * 8)); return [Math.cos(a) * r, -v * 3.2, Math.sin(a) * r]; }), k.M("#d9a9a4", {roughness: 1, flatShading: true, side: THREE.DoubleSide}), 0, 0, 0, g); k.mesh(k.cyl(2.35, 2.3, .22, 24), k.M("#a9c48a", {roughness: 1}), 0, .05, 0, g); k.inst(k.cyl(.07, .12, 1.8, 7), k.M("#8a6250"), [[0, 1, 0]], g); k.inst(crownGeo(k, 420, .12), flakeMat(), [[0, 2.5, 0, 0, 0, 0, 1.25, 1.1, 1.25, "#ffc4d2"], [.8, 2.1, .3, 0, 1, 0, .8, .8, .8, "#ffdde4"], [-.8, 2.2, -.2, 0, 2, 0, .85, .8, .85, "#ffb0c4"]], g); k.inst(new THREE.SphereGeometry(.84, 12, 9), k.M("#f3a4b8"), [[0, 2.5, 0, 0, 0, 0, 1.25, 1, 1.25], [.8, 2.1, .3, 0, 0, 0, .8], [-.8, 2.2, -.2, 0, 0, 0, .85]], g); k.anim.push(t => { g.position.y = y + Math.sin(t * .35 + i * 2) * .4; }); });
    // havo sharlari
    [[-21, 10, -30, "#f08a9a"], [23, 14, -36, "#e0b068"], [-11, 15, -58, "#a9bcec"], [10, 12, -70, "#ffffff"]].forEach(([x, y, z, c], i) => { const g = new THREE.Group(); g.position.set(x, y, z); k.world.add(g); k.mesh(k.lathe([[.3, -1.9], [.9, -1.3], [1.6, -.2], [1.7, .7], [1.2, 1.6], [.5, 2], [0, 2.05]], 28), k.M("#ffffff", {roughness: .6, map: rep(k.tex(128, 8, (g2, w, h) => { g2.fillStyle = c; g2.fillRect(0, 0, w, h); g2.fillStyle = "#fff4ea"; g2.fillRect(w / 2, 0, w / 2, h); }), 7, 1)}), 0, 0, 0, g); k.mesh(k.box(.6, .45, .6), k.M("#a87a4a"), 0, -2.9, 0, g); k.inst(k.cyl(.015, .015, .9, 4), k.M("#a87a4a"), [[-.26, -2.3, -.26], [.26, -2.3, -.26], [-.26, -2.3, .26], [.26, -2.3, .26]], g); k.anim.push(t => { g.position.y = y + Math.sin(t * .25 + i) * .8; g.position.x = x + Math.sin(t * .1 + i) * 1.4; }); });
    k.urns(D9, "#fffaf6", F, {roughness: .35}); k.candles(1.75, CZ, "#fff0ea"); k.stage("#fffaf6", {roughness: .2}, "#e0b068");
    // oltin darvoza
    k.mesh(k.archRim("round", 2.75, 3.2, 2.75, .13, .16), gold, 0, .2, -37.3); const bars = []; for (let i = -8; i <= 8; i++) if (Math.abs(i) > 3) { const x = i * .32, h = 3.2 + Math.sqrt(2.75 * 2.75 - x * x); bars.push([x, .2 + h / 2, -37.2, 0, 0, 0, 1, h, 1]); } k.inst(k.cyl(.03, .03, 1, 8), gold, bars); k.inst(k.tube(Array.from({length: 26}, (_, i) => { const a = i * .42, r = .42 - i * .015; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), .022, 60, 6), gold, [1.4, 2.6, 3.8, 4.8].flatMap(y => [[-1.9, y, -37.1], [1.9, y, -37.1, 0, PI, 0]]));
    k.garland([[-2.9, .5, -36.9], [-2.9, 3.2, -36.9], [-2, 5.5, -36.9], [0, 6.3, -36.9], [2, 5.5, -36.9], [2.9, 3.2, -36.9], [2.9, .5, -36.9]], 480, F, .21, .32);
  }});

/* 21 --------------------------------------------------------------- */
add({id: "loft", sign: ["#241d1a", "#fff0dc", "#d08a4a"], nameY: 3.55, nameZ: -37.5, rope: 3.2, exposure: .95, name: "Loft", desc: "G'isht devor, katta derazalar, Edison lampalari va ko'katlar", bg: "#2b2320", fog: [30, 84],
  hemi: ["#fff0e0", "#5a4438", .7], sun: ["#ffe4c4", .6, [8, 8, 4]], env: ["#ffeedd", "#3f302a", "#ffc07a"], text: {fill: "#fff3e2", glow: "#ff8a4a", sub: "#ffe0bc"}, petal: "#f7e0d0", accent: "#8a5238",
  build(k) {
    const st = k.M("#24262a", {metalness: .6, roughness: .45}), F = ["#ffffff", "#f3d9c4", "#d98a6a", "#fff3e6", "#b8503f"];
    const bt = (rx, ry) => k.tex(512, 512, (g, w) => { g.fillStyle = "#6a5a50"; g.fillRect(0, 0, w, w); for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) { const v = k.rr(-22, 22); g.fillStyle = `rgb(${172 + v},${92 + v * .8},${68 + v * .7})`; g.fillRect(x * 96 + (y % 2) * 48 + 2, y * 32 + 2, 92, 28); if (k.rnd() < .14) { g.fillStyle = "rgba(240,225,210,.25)"; g.fillRect(x * 96 + (y % 2) * 48 + 2, y * 32 + 2, 92, 28); } } }, rx, ry);
    this.floor = k.ground(rep(planks(k, "#4a3020", ["#a8774c", "#9c6b42", "#b5845a", "#a27048"]), 4, 12), {roughness: .35}); k.aisle("#f7eee2", {roughness: .95});
    k.inst(k.archWall(6, 9, .7, "round", 2.05, 4.6, 1.3), k.M("#ffffff", {map: bt(1.6, 2.4), roughness: .95}), k.sides(8.7, k.BAYS_Z)); const dt = k.tex(256, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#8fb4e0"); q.addColorStop(.6, "#ffe3c0"); q.addColorStop(1, "#f0b888"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 11; i++) { const bw = k.rr(24, 46), bh = k.rr(70, 230); g.fillStyle = ["#7f86a4", "#98889a", "#6d7694"][i % 3]; const x = i * 25 - 10; g.fillRect(x, h - bh, bw, bh); g.fillStyle = "#ffe0a4"; for (let y = h - bh + 8; y < h; y += 13) for (let q2 = 4; q2 < bw - 5; q2 += 9) if (k.rnd() < .5) g.fillRect(x + q2, y, 4, 6); } });
    k.inst(k.archFill("round", 2.05, 4.6, 1.3), new THREE.MeshBasicMaterial({map: dt, color: "#f0f0f0"}), k.sides(8.6, k.BAYS_Z)); const W = []; for (const x of [-1.37, -.68, 0, .68, 1.37]) W.push([x, 2.95, .055, 5.9]); for (const y of [.9, 1.8, 2.7, 3.6, 4.5]) W.push([0, y, 4.1, .055]); k.BAYS_Z.forEach(z => { for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 8.45, 0, z); g.rotation.y = -s * PI / 2; k.world.add(g); k.inst(k.box(1, 1, .06), st, W.map(q => [q[0], q[1], 0, 0, 0, 0, q[2], q[3], 1]), g); } }); k.inst(k.archRim("round", 2.05, 4.6, 1.3, .1, .08), st, k.sides(8.02, k.BAYS_Z));
    // po'lat fermalar
    const T = [], bar = (x0, y0, x1, y1, z, t) => { const L = Math.hypot(x1 - x0, y1 - y0); T.push([(x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0), L, t, t]); }; k.COLS_Z.forEach(z => { bar(-8.2, 7.6, 8.2, 7.6, z, .13); bar(-8.2, 8.5, 0, 10.4, z, .13); bar(0, 10.4, 8.2, 8.5, z, .13); for (let i = -4; i <= 4; i++) { const x = i * 1.9, y = 10.4 - Math.abs(x) * .232; bar(x, 7.6, x, y, z, .07); if (i < 4) { const X = (i + 1) * 1.9; if (i < 0) bar(x, 7.6, X, 10.4 - Math.abs(X) * .232, z, .06); else bar(x, y, X, 7.6, z, .06); } } }); k.inst(k.box(1, 1, 1), st, T); k.inst(k.box(.24, 8.6, .24), st, k.pairs(7.85, k.COLS_Z, 4.3)); k.inst(k.box(8.6, .12, 50), k.M("#ffffff", {map: rep(planks(k, "#33241c", ["#6a4a36", "#5e412f", "#745340"]), 4, 10), roughness: .9, emissive: "#3a2618", emissiveIntensity: .5}), [[-4.15, 9.6, -16, 0, 0, .228], [4.15, 9.6, -16, 0, 0, -.228]]);
    k.inst(k.cyl(.3, .3, 48, 20), k.M("#b9bcc0", {metalness: .8, roughness: .35}), [[-5.4, 7.1, -16, PI / 2], [5.4, 7.1, -16, PI / 2]]); k.inst(new THREE.TorusGeometry(.31, .03, 8, 24), st, k.pairs(5.4, Array.from({length: 24}, (_, i) => 7 - i * 2), 7.1));
    // lampalar va osma ko'katlar
    const B = []; for (let i = 0; i < 74; i++) B.push([k.rr(-4.2, 4.2), k.rr(4.7, 6.8), 2 - i * .5]); k.inst(k.cyl(.008, .008, 1, 4), st, B.map(p => [p[0], (p[1] + 7.6) / 2, p[2], 0, 0, 0, 1, 7.6 - p[1], 1])); k.inst(k.lathe([[0, -.18], [.09, -.12], [.11, -.03], [.05, .1], [.04, .16], [0, .16]], 14), new THREE.MeshStandardMaterial({color: k.lin("#ffc47a"), emissive: k.lin("#ff9f3a"), emissiveIntensity: .9, transparent: true, opacity: .75, roughness: .05}), B); k.flames(B.map(p => [p[0], p[1] - .03, p[2]]), "#ffb45a", 1.3);
    k.COLS_Z.forEach(z => { for (let i = 0; i < 130; i++) { const x = k.rr(-7.6, 7.6); k.leaf(x, 7.6 - k.rnd() * k.rnd() * (Math.abs(x) > 4.6 ? 2.6 : 1.1), z + k.rr(-.35, .35), k.rr(.16, .34), ["#5f8a52", "#7a9f62", "#48703f"][i % 3]); if (i % 9 === 0) k.bloom(x, 7.5 - k.rnd() * .7, z + .35, .17, F[i % 5], 0, -.2, 1); } });
    k.light("#ffc07a", 1, 22, 0, 5.4, -6); k.light("#ffc07a", 1, 22, 0, 5.4, -18); k.light("#ffd6a4", 1.2, 18, 0, 5, -31); k.stands(D9, "#24262a", F, {metalness: .6, roughness: .4}); k.candles(1.75, CZ, "#ffe6cc"); k.stage("#c49a70", {roughness: .5}, "#ffc07a", true);
    k.mesh(k.box(17.4, 11, .4), k.M("#ffffff", {map: bt(4, 3), roughness: .95}), 0, 5.5, -40); const hp = Array.from({length: 60}, (_, i) => { const a = i / 59 * PI * 2; return [Math.pow(Math.sin(a), 3) * 2.75, 3.25 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * .17, -37.6]; }); k.mesh(k.tube(hp, .05, 160, 8), k.glow("#ff8f9f")); k.points(hp, "#ff5a78", 1.7, {opacity: .5}); k.garland([[-4.6, .5, -36.8], [-3.6, 1.2, -36.9], [-2.3, .5, -36.5]], 170, F, .22, .46); k.garland([[4.6, .5, -36.8], [3.6, 1.2, -36.9], [2.3, .5, -36.5]], 170, F, .22, .46);
  }});

/* 22 --------------------------------------------------------------- */
add({id: "shale", sign: ["#3a2418", "#fff1dc", "#e0a860"], nameY: 0, rope: 3.4, signY: 4.7, exposure: .92, name: "Tog' shalesi", desc: "Uchburchak yog'och zal, qorli cho'qqilar va ko'l manzarasi", bg: "#b9cfe4", fog: [44, 160], open: 1,
  hemi: ["#fff4e6", "#7a5a44", .72], sun: ["#ffd8a4", .95, [6, 8, -9]], env: ["#f3ece6", "#5a4030", "#ffc880"], text: {fill: "#fff1dc", glow: "#7a4420", sub: "#ffe0b0"}, petal: "#ffffff", accent: "#8a5a38",
  build(k) {
    const wt = planks(k, "#6a4024", ["#b57a4a", "#a86e40", "#c08856", "#ae7446"]), wood = k.M("#b57a4a", {roughness: .6}), dark = k.M("#6d432a", {roughness: .6}), iron = k.M("#25211f", {metalness: .7, roughness: .4}), F = ["#ffffff", "#fff3e4", "#f0c4a4", "#d88a70", "#eef2e0"];
    k.sky([[0, "#4a7fc0"], [.3, "#9cc0e4"], [.44, "#f7d9c4"], [.5, "#ffe9cc"], [1, "#8fa8b4"]], k.clouds(18, "rgba(255,240,230,.7)", .22, .45));
    ridge(k, 150, 34, 0, -3, -78, 34, 1.3, "#6f86a8", "#ffffff", .3); ridge(k, 110, 22, -52, -3, -16, 26, 2.6, "#6f86a8", "#ffffff", .32, PI / 2); ridge(k, 110, 22, 52, -3, -16, 26, 4.1, "#6f86a8", "#ffffff", .32, -PI / 2); ridge(k, 130, 16, 0, -2.5, -64, 11, 5.2, "#3f5f58", "#6a8a78", .5);
    const lake = k.mesh(new THREE.PlaneGeometry(150, 150), k.M("#5f97b8", {roughness: .06, metalness: .4}), 0, -1.4, -30); lake.rotation.x = -PI / 2;
    const TR = []; for (let i = 0; i < 80; i++) { const s = i % 2 ? 1 : -1; TR.push(i < 56 ? [s * k.rr(11, 32), k.rr(-56, 6), k.rr(.9, 2)] : [s * k.rr(5, 26), k.rr(-60, -50), k.rr(1, 1.9)]); } k.inst(new THREE.ConeGeometry(1, 1.5, 9), new THREE.MeshStandardMaterial({roughness: 1, flatShading: true}), TR.flatMap(p => [0, 1, 2, 3].map(q => [p[0], -1.4 + (.9 + q * .8) * p[2], p[1], 0, q, 0, (1.15 - q * .25) * p[2], p[2], (1.15 - q * .25) * p[2], ["#2f5548", "#3a6554", "#27493f"][(q + TR.indexOf(p)) % 3]])));
    this.floor = k.ground(rep(wt.clone(), 4, 11), {roughness: .3}, 15.4, 46); this.floor.material.map.needsUpdate = true; this.floor.position.z = -15.5; k.mesh(k.box(15.8, 1.2, 46.4), dark, 0, -.65, -15.5); k.aisle("#fbf6ee", {roughness: .95});
    // A shaklidagi karkas
    const Z = [6, 2, -2, -6, -10, -14, -18, -22, -26, -30, -34, -38], half = 7.5, top = 11.4, L = Math.hypot(half, top), an = Math.atan2(top, half); k.inst(k.box(L + .5, .42, .3), wood, Z.flatMap(z => [[-half / 2, top / 2, z, 0, 0, an], [half / 2, top / 2, z, 0, 0, -an]])); k.inst(k.box(4.2, .26, .24), dark, Z.map(z => [0, 8.1, z])); k.mesh(k.box(.34, .42, 45), dark, 0, top - .1, -16); k.inst(k.box(.2, .2, 45), dark, [2.6, 5.2, 7.8].flatMap(y => { const x = half * (1 - y / top); return [[-x, y, -16], [x, y, -16]]; }));
    // pastki yog'och, yuqori yog'och, o'rtasi shisha
    const slab = (y0, y1, m, off) => { for (const s of [-1, 1]) k.mesh(k.surf(1, 1, (u, v) => { const y = y0 + (y1 - y0) * v; return [s * (half * (1 - y / top) + off), y, 6.5 - u * 45]; }), m); }, wm = k.M("#ffffff", {map: rep(wt.clone(), 1, 10), side: THREE.DoubleSide, roughness: .8, emissive: "#5a3218", emissiveIntensity: .35}); wm.map.rotation = PI / 2; wm.map.needsUpdate = true; slab(5.2, top, wm, .22); slab(0, .9, wm, .22); slab(.9, 5.2, new THREE.MeshStandardMaterial({color: k.lin("#dff0ff"), transparent: true, opacity: .13, roughness: .02, metalness: .5, side: THREE.DoubleSide, depthWrite: false}), .1);
    // halqa qandillar
    for (const z of [-6, -16, -26]) { const g = new THREE.Group(); g.position.set(0, 6.3, z); k.world.add(g); k.mesh(ringGeo(1.6, .07, 60), iron, 0, 0, 0, g).rotation.x = PI / 2; k.mesh(ringGeo(1, .05, 48), iron, 0, .55, 0, g).rotation.x = PI / 2; const C = [...Array.from({length: 14}, (_, i) => [Math.cos(i * PI / 7) * 1.6, .2, Math.sin(i * PI / 7) * 1.6]), ...Array.from({length: 8}, (_, i) => [Math.cos(i * PI / 4), .75, Math.sin(i * PI / 4)])]; k.inst(k.cyl(.045, .045, .28, 8), k.M("#fff4e0"), C, g); k.inst(k.cyl(.012, .012, 1.9, 4), iron, [0, 1, 2].map(i => [Math.cos(i * 2.1) * .8, .95, Math.sin(i * 2.1) * .8, Math.sin(i * 2.1) * -.7, 0, Math.cos(i * 2.1) * .7]), g); k.flames(C.map(p => [p[0], p[1] + 6.5, p[2] + z]), "#ffd08a", 1.2); }
    festoon(k, Z.slice(0, 10).flatMap((z, i) => [[[-3.6, 5.7, z], [3.6, 5.7, z - 4], .9, 12], [[3.6, 5.7, z], [-3.6, 5.7, z - 4], .9, 12]].slice(i % 2, i % 2 + 1)), iron, "#ffd694", 1.2);
    // archa shoxlari
    Z.slice(1, 11).forEach(z => { for (let i = 0; i < 46; i++) k.leaf(k.rr(-2, 2), 8 - k.rnd() * .55, z + k.rr(-.2, .2), k.rr(.18, .34), ["#3f6a4a", "#4f7d56", "#335a40"][i % 3]); for (let i = 0; i < 7; i++) k.bloom(k.rr(-1.8, 1.8), 7.8, z + .25, .17, F[i % 5], 0, -.2, 1); });
    k.light("#ffc880", 1, 22, 0, 5.4, -6); k.light("#ffc880", 1, 22, 0, 5.4, -18); k.light("#ffe0b4", 1.2, 16, 0, 4.6, -31); k.inst(k.cyl(.24, .27, 1.25, 16), k.M("#8a5a38", {roughness: .95}), D9.map(p => [p[0], .62, p[1]])); k.inst(k.cyl(.24, .24, .02, 16), k.M("#e0b888"), D9.map(p => [p[0], 1.26, p[1]])); k.ao(D9.map(p => [p[0], 0, p[1]]), 1.1); D9.forEach(p => k.ball(p[0], 1.55, p[1], .44, 46, F, .17, .8)); k.candles(1.75, CZ, "#ffeeda"); k.stage("#d9a878", {roughness: .5}, "#fff0d8");
    // yog'och uchburchak ark
    k.inst(k.box(6.6, .16, .16), wood, [[-1.75, 3.1, -37, 0, 0, 1.03], [1.75, 3.1, -37, 0, 0, -1.03], [-2.1, 2.8, -37.3, 0, 0, 1.03], [2.1, 2.8, -37.3, 0, 0, -1.03]]); k.garland([[-3.3, .5, -36.8], [-2.4, 2, -36.8], [-1.2, 4.1, -36.8], [0, 5.9, -36.8], [.7, 4.9, -36.8]], 330, F, .21, .34); k.garland([[3.4, .4, -36.7], [2.9, 1.2, -36.8], [2.5, 1.9, -36.8]], 110, F, .2, .3);
  }});

/* 23 --------------------------------------------------------------- */
add({id: "santorini", sign: ["#ffffff", "#1f5fae", "#4f93d8"], nameY: 0, rope: .1, signY: 4.4, exposure: .86, name: "Santorini", desc: "Oppoq uylar, ko'k gumbazlar, bugenvilla va moviy dengiz", bg: "#bfe0f4", fog: [44, 150], open: 1,
  hemi: ["#f6fbff", "#c4c0b4", .78], sun: ["#fff0d0", 1.1, [7, 11, 5]], env: ["#eaf6ff", "#b0b8b8", "#fff0c8"], text: {fill: "#1f5fae", glow: "", sub: "#b03a7a"}, petal: "#f79ac4", accent: "#2f7fd0",
  build(k) {
    const wh = k.M("#fffefb", {roughness: .85}), blue = k.M("#2a6fd0", {roughness: .35}), sh = k.M("#2f7fc4", {roughness: .7}), F = ["#e8388a", "#ff6fae", "#f7a4cc", "#ffffff", "#c42a7a"];
    k.sky([[0, "#2f86dc"], [.32, "#86c4f0"], [.49, "#eaf6fb"], [.5, "#d6ecf4"], [1, "#4a9fd0"]], k.clouds(14, "rgba(255,255,255,.7)", .22, .45));
    const sea = k.mesh(new THREE.PlaneGeometry(260, 260, 60, 60), k.M("#1f86c4", {roughness: .12, metalness: .3}), 0, -9, -40), sa = sea.geometry.attributes.position, s0 = sa.array.slice(); sea.rotation.x = -PI / 2; k.anim.push(t => { for (let i = 0; i < sa.count; i++) sa.setZ(i, Math.sin(s0[i * 3] * .3 + t) * .14 + Math.cos(s0[i * 3 + 1] * .4 + t * .8) * .14); sa.needsUpdate = true; });
    ridge(k, 90, 16, -34, -9.5, -92, 13, 2.2, "#8fa4bc", "#b4c0cc", .5); ridge(k, 60, 14, 48, -9.5, -88, 9, 3.7, "#8fa4bc", "#b4c0cc", .5); k.points(Array.from({length: 200}, () => [k.rr(-60, 60), -8.7, k.rr(-100, -45)]), "#ffffff", .8, {opacity: .7});
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, w); for (let i = 0; i < 34; i++) { const x = (i % 6) * 88 + k.rr(-14, 14) + 34, y = Math.floor(i / 6) * 88 + k.rr(-14, 14) + 34, n = 7; g.fillStyle = ["#d3d4d2", "#c4c8ca", "#dedcd6"][i % 3]; g.beginPath(); for (let q = 0; q < n; q++) { const a = q / n * 6.283; g.lineTo(x + Math.cos(a) * k.rr(30, 41), y + Math.sin(a) * k.rr(30, 41)); } g.fill(); } }, 5, 15), {roughness: .7}, 13); k.mesh(k.box(13.4, 9, 48), wh, 0, -4.55, -15); k.aisle("#ffffff", {roughness: .9}, "#4f93d8");
    // terrasa devori va zinapoya uylar
    k.inst(k.box(.45, .75, 44), wh, [[-6.45, .37, -14], [6.45, .37, -14]]); k.inst(new THREE.SphereGeometry(.3, 16, 12), wh, k.pairs(6.45, k.COLS_Z, .95));
    const H = [], win = [], dr = [], dm = []; [-1, 1].forEach(s => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = s * (9.6 + r * 4.1 + k.rr(-.4, .4)), z = 6 - i * 5.2 - r * 1.3, h = k.rr(2.2, 3.6), y = -.8 + r * 2.5 + k.rr(-.4, .4), w = k.rr(3, 4), d = k.rr(3.2, 4.6); H.push([x, y + h / 2 - 3, z, 0, 0, 0, w, h + 6, d]); const fx = x - s * (w / 2 + .02); if ((i + r) % 3 === 0) dm.push([x, y + h - .05, z, 0, 0, 0, k.rr(1.25, 1.6)]); (i % 2 ? win : dr).push([fx, y + (i % 2 ? h * .62 : .9), z + k.rr(-.5, .5), 0, 0, 0, 1]); win.push([x + k.rr(-.7, .7), y + h * .6, z + d / 2 + .02, 0, PI / 2, 0, 1]); } }); k.inst(k.box(1, 1, 1), wh, H); k.inst(k.box(.1, .8, .55), blue, win); k.inst(k.box(.1, 1.8, .9), blue, dr); k.inst(new THREE.SphereGeometry(1, 32, 16, 0, PI * 2, 0, PI / 2), blue, dm); k.inst(k.cyl(1.04, 1.04, .3, 32), wh, dm.map(p => [p[0], p[1], p[2], 0, 0, 0, p[6], 1, p[6]])); k.inst(k.box(1, 1, 1), wh, dm.flatMap(p => [[p[0], p[1] + p[6] + .3, p[2], 0, 0, 0, .07, .7, .07]]));
    // qo'ng'iroqxona
    const bell = (x, y, z, s) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); k.world.add(g); k.mesh(k.archWall(4.4, 3, .5, "round", .6, 1.3, .6), wh, 0, 0, 0, g); k.mesh(k.archWall(2, 2.4, .5, "round", .5, 1.1, .5), wh, 0, 3, 0, g); k.inst(k.lathe([[.3, 0], [.2, .1], [.15, .38], [0, .44]], 16), k.M("#c99a4a", {metalness: .8, roughness: .35}), [[0, .95, .25], [0, 3.8, .25]], g); k.mesh(k.lathe([[1.04, 0], [.9, .3], [.5, .55], [0, .62]], 24), blue, 0, 5.4, .25, g).scale.z = .3; }; bell(-8.6, 1.6, -30, 1); bell(9.2, 2.6, -17, 1);
    // bugenvillali oq arklar
    const AZ = [-10, -22]; k.inst(k.archWall(8.6, 5.7, .55, "round", 3.2, 1.9, 3), wh, AZ.map(z => [0, 0, z])); AZ.forEach((z, i) => { const s = i % 2 ? -1 : 1; k.garland([[s * 4.1, .5, z + .6], [s * 4, 2.6, z + .65], [s * 3.6, 4.6, z + .65], [s * 1.6, 5.5, z + .65], [-s * .8, 5.6, z + .6]], 420, F, .19, .42); for (let q = 0; q < 90; q++) k.leaf(s * k.rr(1, 4.3), k.rr(3.6, 5.8), z + k.rr(.5, .8), k.rr(.16, .28), ["#5a8f4a", "#74a85c"][q % 2]); });
    // oq pergola va mato
    const PZ = [-16]; k.inst(k.cyl(.09, .09, 4.6, 10), wh, PZ.flatMap(z => [[-3.9, 2.3, z - 2.4], [3.9, 2.3, z - 2.4], [-3.9, 2.3, z + 2.4], [3.9, 2.3, z + 2.4]])); k.inst(k.box(8.4, .12, .14), wh, PZ.flatMap(z => [-2.4, -1.2, 0, 1.2, 2.4].map(d => [0, 4.65, z + d]))); k.inst(k.box(.14, .14, 5.2), wh, k.pairs(3.9, PZ, 4.55)); k.inst(k.surf(8, 40, (u, v) => [(u - .5) * 1.5, -.42 * Math.abs(Math.sin(v * PI * 4)), (v - .5) * 5]), new THREE.MeshStandardMaterial({color: k.lin("#ffffff"), side: THREE.DoubleSide, roughness: .9, transparent: true, opacity: .9}), PZ.flatMap(z => [-2.6, 0, 2.6].map(x => [x, 4.6, z])));
    k.inst(k.lathe([[0, 0], [.22, 0], [.4, .4], [.42, .75], [.22, 1.05], [.26, 1.2], [0, 1.18]], 24), k.M("#2a6fd0", {roughness: .3}), D9.map(p => [p[0], 0, p[1]])); k.ao(D9.map(p => [p[0], 0, p[1]]), 1.2, .5); D9.forEach(p => k.ball(p[0], 1.45, p[1], .46, 50, F, .17, .8)); k.candles(1.75, CZ, "#eaf6ff"); k.stage("#ffffff", {roughness: .6}, "#4f93d8");
    k.mesh(k.archRim("round", 2.6, 2.7, 2.6, .28, .4), wh, 0, .25, -37.3); k.garland([[-2.8, .5, -36.7], [-2.85, 2.6, -36.7], [-2.1, 4.7, -36.7], [-.4, 5.7, -36.7], [1.2, 5.4, -36.7]], 430, F, .2, .38); k.garland([[2.8, .4, -36.6], [2.8, 1.2, -36.7], [2.7, 2, -36.7]], 110, F, .19, .3);
  }});

/* 24 --------------------------------------------------------------- */
add({id: "registon", sign: ["#0d2a52", "#fff0cc", "#e8b85a"], nameY: 0, rope: .1, signY: 4.4, exposure: 1.02, name: "Registon kechasi", desc: "Yoritilgan uch madrasa, minoralar va yulduzli osmon", bg: "#141a3c", fog: [50, 170], open: 1,
  hemi: ["#bcc8ff", "#6a4a34", .55], sun: ["#ffd9a0", .6, [0, 7, 12]], env: ["#8f9ce0", "#2a2030", "#ffbf6a"], text: {fill: "#fff0cc", glow: "#c47a2a", sub: "#ffe0a4"}, petal: "#ffe3b4", accent: "#2a4a90",
  build(k) {
    const gold = k.M("#e8b85a", {metalness: .85, roughness: .3}), F = ["#ffffff", "#ffe3b4", "#6fb8e0", "#ffc48a", "#2f7fb8"];
    k.sky([[0, "#080b22"], [.3, "#141c4c"], [.45, "#3a3a78"], [.5, "#8a5f7a"], [1, "#141a3c"]], (g, w, h) => { for (let i = 0; i < 1300; i++) { g.fillStyle = i % 4 ? "#fff" : "#ffe3b4"; g.globalAlpha = k.rr(.2, 1); const s = k.rnd() < .05 ? 2 : 1; g.fillRect(k.rnd() * w, k.rnd() * h * .46, s, s); } g.globalAlpha = 1; });
    const sq = k.mesh(new THREE.PlaneGeometry(120, 120), k.M("#ffffff", {map: k.tex(512, 512, (g, w) => { g.fillStyle = "#b08a64"; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = k.rr(-12, 12); g.fillStyle = `rgb(${206 + v},${170 + v},${128 + v})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } g.strokeStyle = "#7a5a3c"; g.lineWidth = 7; star8(g, 256, 256, 120, 84); g.stroke(); }, 16, 16), roughness: .55}), 0, -.03, -16); sq.rotation.x = -PI / 2;
    this.floor = k.ground(k.tex(512, 512, (g, w) => { g.fillStyle = "#ead2a8"; g.fillRect(0, 0, w, w); g.lineWidth = 5; g.strokeStyle = "#b5854a"; for (const [x, y, r] of [[256, 256, 200], [0, 0, 110], [w, 0, 110], [0, w, 110], [w, w, 110]]) { star8(g, x, y, r, r * .7); g.fillStyle = r > 150 ? "#dcbc88" : "#2f7fa8"; g.fill(); g.stroke(); } star8(g, 256, 256, 90, 60); g.fillStyle = "#1f5f95"; g.fill(); g.stroke(); }, 4, 14), {roughness: .25}, 12); k.aisle("#1a4a86", {roughness: .95, map: girih(k, "#1f4f8c", "#f0cf86", "#16407a", "#2a6aa8", 2, 28)}, "#e8b85a");
    // madrasa
    const t1 = girih(k, "#1b5fa0", "#ffe9b8", "#2a96b8", "#e0a848", 5, 5), t2 = girih(k, "#c49058", "#fff0cc", "#1f7fae", "#1b5fa0", 9, 3), t3 = girih(k, "#1f8fa8", "#ffe9b8", "#1b5fa0", "#f0c060", 4, 4), e = (m, c, i) => k.M("#ffffff", {map: m, roughness: .5, emissive: c, emissiveIntensity: i});
    const mP = e(t1, "#6a4a20", .5), mW = e(t2, "#8a5520", .55), mN = e(t3, "#a8702a", .5), mm = k.tex(128, 512, (g, w, h) => { g.fillStyle = "#d0a068"; g.fillRect(0, 0, w, h); for (let y = 0; y < 20; y++) for (let x = 0; x < 5; x++) { g.fillStyle = (x + y) % 2 ? "#1f6fa8" : "#2fa0b0"; g.save(); g.translate(x * 32 + (y % 2) * 16, y * 26); g.rotate(PI / 4); g.fillRect(-8, -8, 16, 16); g.restore(); } g.fillStyle = "#f3d79a"; for (const y of [0, 170, 340]) g.fillRect(0, y, w, 14); }), mM = e(rep(mm, 2, 1), "#8a5520", .5), dome = k.M("#2fa8b8", {roughness: .28, emissive: "#136a80", emissiveIntensity: .45}), rm = k.M("#ffe0a0", {emissive: "#ffb050", emissiveIntensity: .5, roughness: .5});
    const madrasa = (x, z, ry, s, domes) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); k.world.add(g);
      k.mesh(k.archWall(13, 14.4, 1.6, "east", 4.1, 6, 5.4), mP, 0, 0, 0, g); k.mesh(k.archRim("east", 4.1, 6, 5.4, .35, .2), rm, 0, 0, 1.5, g); k.mesh(k.archFill("east", 4.1, 6, 5.4), mN, 0, 0, .1, g); k.mesh(k.archFill("east", 1.3, 2.4, 1.6), k.M("#4a2c18", {emissive: "#ff9f3a", emissiveIntensity: .35}), 0, 0, .2, g); const mq = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j * 2; i++) mq.push([(i - (8 - j * 2) / 2) * .72, 7 + j * .8, .5 + j * .16]); k.inst(k.archFill("east", .32, .3, .42), k.M("#ffd694", {side: THREE.DoubleSide, emissive: "#ffb050", emissiveIntensity: .55}), mq, g);
      k.inst(k.box(9, 8, 1.4), mW, [[-11, 4, .5], [11, 4, .5]], g); k.inst(k.archFill("east", .95, 1.7, 1.2), mN, [-1, 1].flatMap(q => [7.9, 10.6, 13.3].flatMap(a => [[q * a, .4, 1.23], [q * a, 4.3, 1.23]])), g); k.inst(k.archRim("east", .95, 1.7, 1.2, .12, .05), rm, [-1, 1].flatMap(q => [7.9, 10.6, 13.3].flatMap(a => [[q * a, .4, 1.22], [q * a, 4.3, 1.22]])), g);
      k.inst(k.lathe([[1.25, 0], [1.05, 7], [.9, 14], [1.25, 14.8], [1.25, 15.4], [.8, 15.5], [.7, 16.2], [0, 16.8]], 28), mM, [[-16.6, 0, .4], [16.6, 0, .4]], g); if (domes) { k.inst(k.cyl(2.5, 2.5, 2.6, 32), mM, [[-10.4, 9.2, -2.5], [10.4, 9.2, -2.5]], g); k.inst(k.surf(66, 16, (u, v) => { const a = u * PI * 2, b = v * PI / 2, r = 2.75 * Math.pow(Math.cos(b), .8) * (1 + .035 * Math.cos(a * 22)); return [Math.cos(a) * r, 4 * Math.sin(b), Math.sin(a) * r]; }), k.M("#2fa8b8", {roughness: .28, side: THREE.DoubleSide, emissive: "#136a80", emissiveIntensity: .45}), [[-10.4, 10.5, -2.5], [10.4, 10.5, -2.5]], g); } };
    madrasa(0, -62, 0, 1.4, true); madrasa(-15.5, -26, PI / 2, .84, false); madrasa(15.5, -26, -PI / 2, .84, false);
    k.points([[-16, .5, -58], [-8, .5, -57], [8, .5, -57], [16, .5, -58], [-13, .5, -34], [-13, .5, -26], [-13, .5, -17], [13, .5, -34], [13, .5, -26], [13, .5, -17]], "#ffb45a", 9, {opacity: .35});
    // chiroqli simlar va ustunlar
    const PZ = [2, -4, -10, -16, -22, -28, -34]; k.inst(k.cyl(.05, .07, 5.4, 10), gold, k.pairs(5.9, PZ, 2.7)); k.inst(new THREE.SphereGeometry(.13, 14, 10), gold, k.pairs(5.9, PZ, 5.45)); festoon(k, PZ.slice(1, 6).flatMap(z => [[[-5.9, 5.4, z], [5.9, 5.4, z - 6], 1, 14], [[5.9, 5.4, z], [-5.9, 5.4, z - 6], 1, 14]]), k.M("#3a2c20"), "#ffd28a", 1.25);
    k.light("#ffc070", 1.1, 20, 0, 5, -5); k.light("#ffc070", 1.1, 20, 0, 5, -17); k.light("#ffd8a4", 1.3, 16, 0, 4.8, -31); k.urns(D9, "#1d7fb4", F, {roughness: .2}); k.candles(1.75, CZ, "#ffe6bc"); k.stage("#ead2a8", {roughness: .3}, "#e8b85a");
    k.mesh(k.archRim("east", 2.5, 2.9, 2.5, .24, .2), k.M("#ffffff", {map: girih(k, "#1b5fa0", "#ffe9b8", "#2a96b8", "#e0a848", .7, .7), roughness: .4}), 0, .25, -37.4); k.mesh(k.archRim("east", 2.42, 2.9, 2.42, .06, .28), gold, 0, .25, -37.4); k.garland([[-2.8, .5, -36.8], [-3, 2.4, -36.8], [-2.6, 4, -36.8]], 190, F, .2, .32); k.garland([[2.8, .5, -36.8], [3, 2.4, -36.8], [2.6, 4, -36.8]], 190, F, .2, .32);
  }});

/* 25 --------------------------------------------------------------- */
add({id: "sharshara", sign: ["#fffdf6", "#1f6a4a", "#c9a24a"], nameY: 0, rope: .1, signY: 4.4, exposure: .92, name: "Tropik sharshara", desc: "Yashil dara, sharsharalar, lianalar va yog'och yo'lak", bg: "#bfe0d0", fog: [26, 90], open: 1,
  hemi: ["#f0fff6", "#4a6a4a", .78], sun: ["#fff2c8", 1.05, [4, 13, 2]], env: ["#e0f7ec", "#4a6a50", "#fff0bc"], text: {fill: "#1f6a4a", glow: "", sub: "#8a6a2a"}, petal: "#fff0f6", accent: "#2f8f6a",
  build(k) {
    const F = ["#ffffff", "#ff7fa8", "#ffc45a", "#ff9f7a", "#f7d0e4"], G = ["#2f7a4a", "#4a9a56", "#6ab05c", "#3a8a5a"];
    k.sky([[0, "#5fb4e4"], [.35, "#bfe6ee"], [.5, "#f4faea"], [1, "#6aa47a"]], k.clouds(18, "rgba(255,255,255,.75)", .16, .44));
    // qoya devorlar
    const rock = (s) => { const g = k.surf(90, 22, (u, v) => { const z = 10 - u * 66, n = Math.sin(z * .55 + v * 5) * .7 + Math.sin(z * 1.3 + v * 11 + s) * .4 + Math.floor(v * 7) * .32; return [s * (9.6 + n * .9 + v * 1.6 + (z < -40 ? 0 : 0)), -1.5 + v * 14, z + Math.sin(v * 9 + z) * .3]; }), a = g.attributes.position, c = []; for (let i = 0; i < a.count; i++) { const y = a.getY(i), m = .5 + .5 * Math.sin(a.getZ(i) * .8 + y * 1.4) * Math.cos(y * 1.1), q = k.lin("#8a8a78").lerp(k.lin("#5f9a58"), Math.min(1, Math.max(0, (m - .45) * 2.4 + (y > 10 ? .8 : 0)))); c.push(q.r, q.g, q.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); k.mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); }; rock(1); rock(-1);
    { const g = k.surf(60, 20, (u, v) => { const a = PI * u, n = Math.sin(u * 40 + v * 6) * .5 + Math.floor(v * 6) * .3; return [Math.cos(a) * (12 + n), -1.5 + v * 15, -46 - Math.sin(a) * (8 + n)]; }), a = g.attributes.position, c = []; for (let i = 0; i < a.count; i++) { const q = k.lin("#7f8674").lerp(k.lin("#5f9a58"), k.rr(0, .7)); c.push(q.r, q.g, q.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); k.mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); }
    // suv
    const w = k.mesh(new THREE.PlaneGeometry(26, 74, 40, 70), k.M("#2fa89a", {roughness: .08, metalness: .25, emissive: "#0c5a54", emissiveIntensity: .3}), 0, -.4, -20), wa = w.geometry.attributes.position, w0 = wa.array.slice(); w.rotation.x = -PI / 2; k.anim.push(t => { for (let i = 0; i < wa.count; i++) wa.setZ(i, Math.sin(w0[i * 3] * .9 + t * 1.3) * .05 + Math.cos(w0[i * 3 + 1] * .8 + t) * .05); wa.needsUpdate = true; });
    // sharsharalar
    const ft = rep(k.tex(256, 512, (g, W, h) => { g.clearRect(0, 0, W, h); for (let i = 0; i < 330; i++) { const x = k.rnd() * W, y = k.rnd() * h, l = k.rr(50, 230), e = Math.sin(x / W * PI); g.fillStyle = i % 3 ? "#ffffff" : "#bfeaf0"; g.globalAlpha = k.rr(.1, .5) * Math.pow(e, .6); for (const d of [0, -h]) g.fillRect(x, y + d, k.rr(1, 5), l); } g.globalAlpha = 1; }), 1, 1.4), fm = new THREE.MeshBasicMaterial({map: ft, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: "#f7fffe"}); k.anim.push(t => { ft.offset.y = (t * .42) % 1; });
    const fall = k.surf(10, 24, (u, v) => { const o = Math.pow(1 - v, 2); return [(u - .5) * (1 + (1 - v) * -.0 + v * .12), (1 - v) * 1, (1 - o) * .9 + Math.sin(u * 9) * .04]; }), FL = [[0, -.5, -52.6, 0, 6.6, 13], [-5.4, -.5, -51, .35, 2.6, 12], [5.4, -.5, -51, -.35, 2.6, 11.4]].concat([[-1, -5, 2.4, 11], [1, -12, 3, 12], [-1, -20, 3.2, 12], [1, -28, 2.6, 11.5], [-1, -34, 2.2, 11]].map(([s, z, W, h]) => [s * 10.7, -.5, z, -s * PI / 2, W, h])); k.inst(fall, fm, FL.map(f => [f[0], f[1], f[2], 0, f[3], 0, f[4], f[5], 1.6])); k.inst(fall, fm, FL.map(f => [f[0], f[1], f[2], 0, f[3], 0, f[4] * .7, f[5], 2]));
    puffs(k, FL.flatMap(f => Array.from({length: 13}, () => { const q = k.rr(-.5, .5) * f[4], s = Math.sin(f[3]), c = Math.cos(f[3]); return [f[0] + c * q + s * k.rr(1, 2.2), k.rr(-.3, .9), f[2] - s * q + c * k.rr(1, 2.4)]; })), "#ffffff", 2.3, .42);
    // yog'och yo'lak
    const pl = []; for (let i = 0; i < 103; i++) pl.push([0, -.05, 7 - i * .4, 0, k.rr(-.008, .008), 0, 1, 1, 1, ["#b98a5c", "#a87a4e", "#c4986a"][i % 3]]); k.inst(k.box(11.2, .1, .36), new THREE.MeshStandardMaterial({roughness: .85}), pl); this.floor = k.mesh(new THREE.PlaneGeometry(13.4, 46), new THREE.MeshBasicMaterial({visible: false}), 0, .01, -14); this.floor.rotation.x = -PI / 2; k.aisle("#fffdf6", {roughness: .95}, "#c9a24a");
    const post = k.pairs(5.5, Array.from({length: 21}, (_, i) => 6 - i * 2), .3); k.inst(k.cyl(.08, .1, 1.3, 8), k.M("#8a5f3a", {roughness: .95}), post); k.inst(k.tube([[0, .85, 0], [0, .6, -1], [0, .85, -2]], .03, 10, 6), k.M("#e6d3ac", {roughness: 1}), post.map(p => [p[0], 0, p[2]]));
    // tropik barglar
    const frond = k.surf(6, 14, (u, v) => { const W = .4 * Math.sin(PI * Math.min(1, v * .93 + .06)) * (Math.floor(v * 28) % 2 ? 1 : .5); return [(u - .5) * 2 * W, v * 1.2 - v * v * 1.7 - Math.abs(u - .5) * .3, v * 2]; }), lf = k.surf(4, 10, (u, v) => { const W = .34 * Math.pow(Math.sin(PI * Math.min(1, v * .96 + .02)), .7); return [(u - .5) * 2 * W, v * 1.5 - v * v * .8 + Math.abs(u - .5) * .16, v * .95]; }), fr = [], lv = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * k.rr(6.3, 8.8), z = k.rr(-40, 6), y = k.rr(-.3, .1); for (let q = 0; q < 10; q++) (i % 3 ? fr : lv).push([x, y, z, k.rr(-.45, .1), q * .63 + i, 0, k.rr(.75, 1.4), undefined, undefined, G[(i + q) % 4]]); } for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, y = k.rr(4, 13), z = k.rr(-44, 6); for (let q = 0; q < 6; q++) fr.push([s * (10 + y * .1), y, z, k.rr(-.2, .5), -s * PI / 2 + k.rr(-1.3, 1.3), 0, k.rr(.8, 1.5), undefined, undefined, G[q % 4]]); } const gm = () => new THREE.MeshStandardMaterial({roughness: .65, side: THREE.DoubleSide}); k.inst(frond, gm(), fr); k.inst(lf, gm(), lv);
    // palmalar
    const tk = k.tube([[0, 0, 0], [.4, 2.6, 0], [.6, 5, 0], [1.2, 7.4, 0]], .16, 16, 8), PT = [[-7.6, 1], [7.8, -4], [-8, -14], [7.6, -21], [-7.8, -30], [7.8, -37]]; k.inst(tk, k.M("#8f6f4e", {roughness: 1}), PT.map((p, i) => [p[0], -.4, p[1], 0, p[0] < 0 ? 0 : PI, 0])); k.inst(frond, gm(), PT.flatMap(p => Array.from({length: 13}, (_, q) => [p[0] + (p[0] < 0 ? 1.2 : -1.2), 7, p[1], k.rr(-.2, .2), q * .483, 0, 1.55, undefined, undefined, G[q % 4]])));
    // lianalar arki
    const AZ = [-5, -17, -29]; AZ.forEach((z, i) => { const P = [[-5.5, .2, z], [-5.2, 3, z + .2], [-3.4, 5.4, z], [0, 6.3, z - .2], [3.4, 5.4, z], [5.2, 3, z + .2], [5.5, .2, z]]; k.mesh(k.tube(P, .1, 50, 7), k.M("#7a5a3c", {roughness: 1})); k.mesh(k.tube(P.map((p, q) => [p[0] * .985, p[1] + Math.sin(q * 2) * .14, p[2] + Math.cos(q * 2) * .16]), .05, 50, 6), k.M("#5f7a44", {roughness: 1})); const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))); for (let q = 0; q < 230; q++) { const p = c.getPoint(k.rnd()); k.leaf(p.x + k.rr(-.3, .3), p.y + k.rr(-.45, .25), p.z + k.rr(-.3, .3), k.rr(.2, .42), G[q % 4]); if (q % 3 === 0) k.bloom(p.x + k.rr(-.25, .25), p.y + k.rr(-.3, .2), p.z + .3, k.rr(.15, .27), F[(q / 3 + i) % 5], 0, 0, 1); } });
    k.points(Array.from({length: 90}, () => [k.rr(-6, 6), k.rr(.6, 5), k.rr(-36, -5)]), "#fff6b0", .22, {opacity: .8}); k.light("#fff2cc", .6, 18, 0, 5, -30);
    k.inst(k.cyl(.26, .22, 1.1, 14), k.M("#a87a4e", {roughness: .9}), D9.map(p => [p[0], .55, p[1]])); D9.forEach(p => k.ball(p[0], 1.42, p[1], .46, 46, F, .18, .8, 60)); k.candles(1.75, CZ, "#eafff4"); k.stage("#e9d3ac", {roughness: .7}, "#c9a24a");
    k.mesh(ringGeo(2.75, .09, 90), k.M("#9a6f46", {roughness: .8}), 0, 3.05, -37); k.garland(Array.from({length: 14}, (_, i) => { const a = i / 13 * PI * 2; return [Math.cos(a) * 2.75, 3.05 + Math.sin(a) * 2.75, -36.9]; }), 520, F, .21, .34); for (let i = 0; i < 200; i++) { const a = k.rnd() * 6.3; k.leaf(Math.cos(a) * k.rr(2.5, 3.2), 3.05 + Math.sin(a) * k.rr(2.5, 3.2), -37, k.rr(.25, .5), G[i % 4]); }
  }});

return {list: H, kit, get: id => H.find(h => h.id === id) || H[0]};
})();
