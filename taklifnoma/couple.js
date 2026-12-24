/* Kelin-kuyov: kostyum va to'y ko'ylagidagi manekenlar (tashqi model yuklanmaydi) */
window.TK_COUPLE = function (k) {
  const {PI} = k, V = (...a) => new THREE.Vector3(...a);
  const skin = k.M("#f1ddd0", {roughness: .42}), gold = k.M("#d8b060", {metalness: .95, roughness: .2});
  const suit = k.M("#1b2440", {roughness: .62, side: THREE.DoubleSide}), lapel = k.M("#0d1226", {roughness: .25}), shirt = k.M("#ffffff", {roughness: .7, side: THREE.DoubleSide}), shoe = k.M("#0b0b10", {roughness: .15});
  // kesimlar bo'yicha shakl: [y, rx, rz, siljish z]
  function loft(S, seg, fold) {
    const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    const at = (v, i) => { const f = v * (S.length - 1), n = Math.min(S.length - 2, Math.floor(f)), t = f - n, g = q => S[Math.max(0, Math.min(S.length - 1, q))][i] || 0; return cr(g(n - 1), g(n), g(n + 1), g(n + 2), t); };
    return k.surf(seg || 40, S.length * 5, (u, v) => { const a = -u * PI * 2, y = at(v, 0), f = fold ? fold(a, v) : 0; return [Math.cos(a) * (at(v, 1) + f), y, Math.sin(a) * (at(v, 2) + f) + at(v, 3)]; });
  }
  function limb(pts, rs, mat, g) { // egiluvchan qo'l/oyoq
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 24, F = c.computeFrenetFrames(n, false);
    k.mesh(k.surf(16, n, (u, v) => { const i = Math.round(v * n), p = c.getPoint(v), f = v * (rs.length - 1), q = Math.min(rs.length - 2, Math.floor(f)), r = rs[q] + (rs[q + 1] - rs[q]) * (f - q), a = u * PI * 2; return [p.x + (F.normals[i].x * Math.cos(a) + F.binormals[i].x * Math.sin(a)) * r, p.y + (F.normals[i].y * Math.cos(a) + F.binormals[i].y * Math.sin(a)) * r, p.z + (F.normals[i].z * Math.cos(a) + F.binormals[i].z * Math.sin(a)) * r]; }), mat, 0, 0, 0, g);
  }
  const head = (g, y, s) => { const h = k.mesh(new THREE.SphereGeometry(1, 36, 28), skin, 0, y, .012, g); const a = h.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getY(i); a.setX(i, a.getX(i) * (t < 0 ? 1 - .3 * t * t : 1)); a.setZ(i, a.getZ(i) * (t < 0 ? 1 - .16 * t * t : 1) + (t < -.3 ? .1 * -t : 0)); } h.geometry.computeVertexNormals(); h.scale.set(.083 * s, .118 * s, .1 * s); return h; };
  const root = new THREE.Group(); root.position.set(0, .3, -35.1); k.world.add(root);

  /* kuyov */
  const G = new THREE.Group(); G.position.x = -.4; G.rotation.y = .2; root.add(G);
  for (const s of [-1, 1]) {
    limb([[s * .095, .95, 0], [s * .1, .5, .01], [s * .115, .07, -.005]], [.1, .076, .066], suit, G);
    const f = k.mesh(new THREE.SphereGeometry(1, 20, 14), shoe, s * .12, .04, .06, G); f.scale.set(.052, .045, .14); f.rotation.y = s * .12;
  }
  k.mesh(loft([[.8, .19, .135, 0], [.95, .182, .128, 0], [1.1, .162, .112, 0], [1.27, .196, .128, .004], [1.4, .212, .12, 0], [1.475, .17, .088, -.008], [1.515, .075, .062, -.01]]), suit, 0, 0, 0, G);
  k.mesh(k.surf(6, 12, (u, v) => { const y = 1.12 + v * .375, w = .012 + .064 * v; const x = (u - .5) * 2 * w; return [x, y, (v < .75 ? .121 + .014 * Math.sin(v * PI / 1.1) : .135 - (v - .75) * .28) - x * x * 3]; }), shirt, 0, 0, 0, G);
  for (const s of [-1, 1]) k.mesh(k.surf(3, 12, (u, v) => { const y = 1.1 + v * .39, a = .01 + .064 * v, b = a + .055 * Math.sin(Math.min(1, v * 1.25) * PI * .62) * (v > .86 ? 1 - (v - .86) * 5 : 1), x = a + (b - a) * u; return [s * x, y, (v < .75 ? .131 + .014 * Math.sin(v * PI / 1.1) : .145 - (v - .75) * .29) - x * x * 2.2]; }), new THREE.MeshStandardMaterial({color: k.lin("#0a0f20"), roughness: .22, side: THREE.DoubleSide}), 0, 0, 0, G);
  for (const s of [-1, 1]) { const w = k.mesh(new THREE.ConeGeometry(.03, .062, 12), lapel, s * .034, 1.487, .094, G); w.rotation.z = s * PI / 2; w.scale.z = .5; } k.mesh(new THREE.SphereGeometry(.014, 12, 8), lapel, 0, 1.487, .1, G);
  k.inst(new THREE.SphereGeometry(.009, 10, 8), gold, [[.012, 1.07, .124], [.012, 1, .132]], G);
  limb([[-.205, 1.42, -.005], [-.262, 1.18, -.01], [-.252, .94, .045]], [.066, .055, .042], suit, G); limb([[.205, 1.42, -.005], [.285, 1.2, .02], [.2, 1.08, .165]], [.066, .055, .043], suit, G);
  k.inst(new THREE.SphereGeometry(1, 20, 16), suit, [[-.197, 1.415, -.005, 0, 0, 0, .07, .066, .07], [.197, 1.415, -.005, 0, 0, 0, .07, .066, .07]], G); k.inst(new THREE.SphereGeometry(1, 16, 12), skin, [[-.25, .89, .055, 0, 0, 0, .03, .058, .036], [.165, 1.075, .19, 0, 0, .6, .054, .03, .034]], G);
  k.mesh(k.cyl(.047, .056, .12, 20), skin, 0, 1.55, -.004, G); k.mesh(k.cyl(.058, .066, .045, 24, true), shirt, 0, 1.508, -.004, G); head(G, 1.7, 1);
  { const h = k.mesh(new THREE.SphereGeometry(1, 32, 20, 0, PI * 2, 0, PI * .5), k.M("#2a1d18", {roughness: .5}), 0, 1.728, -.008, G); h.scale.set(.092, .112, .112); h.rotation.x = -.2; }
  const fl = (g, x, y, z, s, n, cols) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i / n) * s; const m = k.mesh(new THREE.SphereGeometry(s * .34, 10, 8), k.M(cols[i % cols.length], {roughness: .8}), x + Math.cos(a) * r, y + Math.sin(a) * r * .9, z - r * r / s * .5, g); m.scale.z = .7; } };
  fl(G, .125, 1.335, .118, .026, 5, ["#ffffff", "#f3c6cf"]);

  /* kelin */
  const B = new THREE.Group(); B.position.x = .42; B.rotation.y = -.2; root.add(B);
  const satin = k.M("#fffdfa", {roughness: .4, side: THREE.DoubleSide}), tulle = new THREE.MeshStandardMaterial({color: k.lin("#ffffff"), transparent: true, opacity: .34, roughness: .9, side: THREE.DoubleSide, depthWrite: false}), lace = k.M("#f5e9de", {roughness: .55});
  const sk = (o, e) => k.surf(140, 26, (u, v) => { const a = u * PI * 2, t = Math.pow(v, 1.35), back = Math.max(0, -Math.sin(a)), r = .128 + t * (.5 + o) + back * Math.pow(v, 3) * .55, f = Math.sin(a * 15 + Math.sin(a * 3) * 1.2) * .03 * Math.pow(v, 1.3) * (1 + e); return [Math.cos(a) * (r + f), 1.0 - v * .995, Math.sin(a) * (r * .95 + f)]; });
  k.mesh(sk(0, 0), satin, 0, 0, 0, B); k.mesh(sk(.045, .7), tulle, 0, 0, 0, B);
  k.mesh(loft([[.98, .13, .1, 0], [1.03, .115, .09, 0], [1.12, .13, .098, .004], [1.23, .148, .118, .016], [1.3, .146, .108, .014]]), satin, 0, 0, 0, B);
  k.mesh(loft([[1.26, .143, .098, .004], [1.34, .158, .086, -.004], [1.385, .12, .066, -.006], [1.415, .05, .048, -.006]]), skin, 0, 0, 0, B);
  k.mesh(new THREE.TorusGeometry(1, .075, 8, 48), gold, 0, 1.03, 0, B).scale.set(.117, .092, .1); B.children[B.children.length - 1].rotation.x = PI / 2; B.children[B.children.length - 1].scale.set(.117, .092, .12);
  // kashta: belda va etakda marvaridlar
  { const L = []; for (let i = 0; i < 240; i++) { const a = k.rnd() * PI * 2, v = Math.pow(k.rnd(), 1.8) * .55, r = .13 + Math.pow(v, 1.35) * .56; L.push([Math.cos(a) * r, 1 - v * .995, Math.sin(a) * r * .95]); } for (let i = 0; i < 120; i++) { const a = k.rnd() * PI * 2, y = k.rr(1.06, 1.28), r = .118 + (y - 1.04) * .14; L.push([Math.cos(a) * r * 1.02, y, Math.sin(a) * r * .8 + .012]); } k.inst(new THREE.SphereGeometry(.0065, 6, 5), k.M("#ffffff", {roughness: .1, metalness: .4, emissive: "#fff0e0", emissiveIntensity: .25}), L, B); }
  for (const s of [-1, 1]) { limb([[s * .155, 1.35, -.004], [s * .222, 1.17, .02], [s * .06, 1.06, .2]], [.036, .032, .022], skin, B); const p = k.mesh(new THREE.SphereGeometry(1, 20, 14), lace, s * .172, 1.315, 0, B); p.scale.set(.052, .058, .058); }
  k.inst(new THREE.SphereGeometry(1, 14, 10), skin, [[-.032, 1.055, .22, 0, 0, 0, .035, .025, .03], [.032, 1.055, .22, 0, 0, 0, .035, .025, .03]], B);
  k.mesh(k.cyl(.036, .044, .14, 18), skin, 0, 1.45, -.004, B); head(B, 1.585, .93);
  { const hair = k.M("#3a241a", {roughness: .45}), h = k.mesh(new THREE.SphereGeometry(1, 32, 22, 0, PI * 2, 0, PI * .55), hair, 0, 1.602, -.01, B); h.scale.set(.086, .11, .106); h.rotation.x = -.26; const b = k.mesh(new THREE.SphereGeometry(.056, 22, 16), hair, 0, 1.63, -.115, B); b.scale.y = .9; }
  k.mesh(new THREE.TorusGeometry(.078, .005, 8, 48), gold, 0, 1.672, -.006, B).rotation.x = PI / 2 - .25; k.inst(new THREE.OctahedronGeometry(.011), k.M("#ffffff", {roughness: .02, metalness: .5, emissive: "#ffffff", emissiveIntensity: .4}), Array.from({length: 9}, (_, i) => { const a = PI * (.1 + i * .1); return [Math.cos(a) * .078, 1.694 + Math.sin(a) * .006 - (Math.sin(a) - .5) * .03 + (i === 4 ? .018 : i % 2 * .008), Math.sin(a) * .074 - .004, 0, 0, 0, 1, 1.7, 1]; }), B);
  k.mesh(k.surf(48, 30, (u, v) => { const a = PI + u * PI, t = Math.pow(v, .8), r = .085 + t * .34, f = Math.sin(u * PI * 13) * .026 * v; return [Math.cos(a) * (r + f), 1.69 - v * 1.66, -.04 + Math.sin(a) * (r * .7 + f) - Math.pow(v, 3) * .55]; }), tulle, 0, 0, 0, B);
  fl(B, 0, 1.06, .275, .1, 26, ["#ffffff", "#f7cdd6", "#fff3e6", "#eaa9b8"]); for (let i = 0; i < 9; i++) { const a = i * .7, m = k.mesh(new THREE.ConeGeometry(.018, .1, 5), k.M("#6f9663"), Math.cos(a) * .11, 1.05 + Math.sin(a) * .1, .24, B); m.rotation.z = a - PI / 2; }
  k.ao([[-.4, 0, 0], [.42, 0, 0]].map(p => [p[0], 0, -35.1]), 1.6).position.y = .292;
  const L = new THREE.SpotLight(k.lin("#fff3e2"), 1.15, 13, .4, .7, 1.3); L.position.set(.4, 6, -29.5); L.target.position.set(0, 1.3, -35.1); k.world.add(L, L.target);
  root.scale.setScalar(1.18);
  k.anim.push(t => { B.rotation.y = -.2 + Math.sin(t * .5) * .03; G.rotation.y = .2 + Math.sin(t * .5 + 1) * .03; });
};
