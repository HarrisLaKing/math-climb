/* The mountain on Math Climb's home, in 3D. index.html stays the boss and calls MAP3D.show([{id, state}], next id): one flag a trail, in map order.
   Green flag = done, gold = next (the climber stands there), colour = open, grey = locked. A tap on a flag presses that trail's own button. Dragging turns the
   mountain a little. The flat picture stays underneath and comes back if 3D can't run. */
(function () {
  var T = window.THREE, F = window.F, img = document.getElementById('mapArt'); if (!T || !F || !F.stage || !img) return;
  var mix = F.mix, sin = Math.sin, cos = Math.cos, PI = Math.PI, box = document.createElement('div'), cv = document.createElement('canvas'), S, now = null, want = null, flags = [], kid, at = -1, goal = 0, walk = 0, turn = 0, turnTo = 0, clouds = [], birds = [], fw = [], cheer = 9, ready = false;
  box.className = 'map3d'; box.appendChild(cv); img.parentNode.insertBefore(box, img);
  function hill(x, z, cx, cz, h, r, p) { var d = Math.sqrt((x - cx) * (x - cx) / (r * r) + (z - cz) * (z - cz) / (r * r)); return h * Math.pow(Math.max(0, 1 - d), p); }
  function bumps(x, z) { return 0.13 * sin(x * 1.7 + z * 0.9) + 0.1 * sin(x * 3.1 - z * 2.3 + 1) + 0.06 * sin(x * 6.3 + z * 4.7); }
  function ground(x, z) { var p = hill(x, z, 0, -2.6, 6.5, 7.4, 1.18), a = hill(x, z, -6.6, -4.6, 3.9, 5.6, 1.15), b = hill(x, z, 7, -4.2, 3.3, 5.4, 1.15), c = hill(x, z, 12, -6, 3.4, 6, 1.1), d = hill(x, z, -12.4, -6, 3, 6, 1.1), h = Math.max(p, a, b, c, d); return h + bumps(x, z) * (0.35 + Math.min(1.6, h * 0.45)); }
  // the trail: back and forth up the face you can see
  var way = [], WAY = 240, curve;
  function trail() { var p = [], i, u, z, x, n = 60; for (i = 0; i <= n; i++) { u = i / n; z = 3.7 - 6.05 * Math.pow(u, 0.93); x = 5.5 * Math.pow(1 - u, 0.8) * sin(-1.35 + u * 13.2) * (0.9 + 0.1 * u); p.push(new T.Vector3(x, 0, z)); } curve = new T.CatmullRomCurve3(p); for (i = 0; i <= WAY; i++) { p = curve.getPointAt(i / WAY); p.y = ground(p.x, p.z) + 0.05; way.push(p); } }
  function step(u, out) { u = Math.max(0, Math.min(1, u)) * WAY; var i = Math.min(WAY - 1, Math.floor(u)); return out.copy(way[i]).lerp(way[i + 1], u - i); }

  function tree(K, x, y, z, s, snow) { K.cyl(0.05 * s, 0.07 * s, 0.25 * s, 6, 0x7a5232, x, y + 0.1 * s, z); [[0.34, 0.5, 0.38], [0.27, 0.45, 0.66], [0.18, 0.38, 0.92]].forEach(function (b, n) { K.cone(b[0] * s, b[1] * s, 8, function (vx, vy) { return snow && vy > -0.02 * s ? 0xf2f8ff : mix(0x1f6a41, 0x58ad5e, (vy + 0.2 * s) / (0.5 * s) + n * 0.12); }, x, y + b[2] * s, z); }); }
  function build(scene) {
    var rnd = F.dice(41), K = F.kit(), g, p, col, c = new T.Color(), i, j, x, y, z, k, n, idx = [], pos = [], cc = [], v = new T.Vector3(), w = new T.Vector3(), near;
    scene.background = new T.Color(0xbfe4f5); scene.fog = new T.Fog(0xcfeaf6, 20, 46); F.light(scene, 0xffffff, 0x9fb27a, 1.9, -5, 8, 7, 1.9); trail();
    // the land: every face one colour, by height and steepness
    g = new T.PlaneGeometry(46, 19, 118, 52); g.rotateX(-PI / 2); g.translate(0, 0, -2.6); p = g.attributes.position; for (i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i))); g = g.toNonIndexed(); g.computeVertexNormals(); p = g.attributes.position; n = g.attributes.normal; col = new Float32Array(p.count * 3);
    for (i = 0; i < p.count; i += 3) { x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; k = n.getY(i); z = y + (rnd() - 0.5) * 0.55;
      c.setHex(z > 4.35 ? mix(0xdcebf7, 0xffffff, rnd()) : z > 3.5 ? (k > 0.72 ? mix(0xb9c4bd, 0xe6eef2, rnd()) : mix(0x8d8478, 0xa79c8c, rnd())) : k < 0.66 && y > 0.9 ? mix(0x96795b, 0xb5977a, rnd()) : z > 2.1 ? mix(0x86a85a, 0xa7bd6b, rnd()) : mix(0x6fb554, 0x97cf67, rnd())); for (j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.deleteAttribute('uv'); scene.add(new T.Mesh(g, F.mat));
    // the trail itself: a sandy ribbon lying on the land, with a dotted middle
    for (i = 0; i <= WAY; i++) { w.copy(way[Math.min(WAY, i + 1)]).sub(way[Math.max(0, i - 1)]); w.y = 0; w.normalize(); for (j = -1; j <= 1; j += 1) { x = way[i].x - w.z * j * 0.2; z = way[i].z + w.x * j * 0.2; pos.push(x, Math.max(ground(x, z), way[i].y - 0.05) + 0.075, z); c.setHex(j ? 0xe2bd83 : 0xf9e3b4).toArray(cc, cc.length); } if (i < WAY) { k = i * 3; idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.setIndex(idx); g.computeVertexNormals(); scene.add(new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})));
    for (i = 3; i < WAY - 2; i += 3) { v.copy(way[i]); K.add(new T.IcosahedronGeometry(0.035, 0), 0xa9743f, v.x, v.y + 0.06, v.z, 0, 0, 0, 1, 0.5, 1); }
    // trees, stones and flowers, never on the trail
    function free(x, z, r) { for (var q = 0; q < WAY; q += 4) if (Math.abs(way[q].x - x) < r && Math.abs(way[q].z - z) < r) return false; return true; }
    for (i = 0, n = 0; i < 900 && n < 74; i++) { x = (rnd() - 0.5) * 34; z = 5.6 - rnd() * 9; y = ground(x, z); if (y > 3.5 || !free(x, z, 0.62)) continue; tree(K, x, y - 0.05, z, 0.75 + rnd() * 0.65, y > 2.9); n++; }
    for (i = 0, n = 0; i < 300 && n < 26; i++) { x = (rnd() - 0.5) * 24; z = 5.4 - rnd() * 8; if (!free(x, z, 0.5)) continue; y = ground(x, z); k = 0.13 + rnd() * 0.24; K.add(new T.IcosahedronGeometry(k, 0), function (a, b) { return mix(0x7d746a, 0xc2b9ab, (b + k) / (2 * k)); }, x, y, z, rnd() * 3, rnd() * 3, 0, 1.3, 0.8, 1); n++; }
    for (i = 0, n = 0; i < 400 && n < 60; i++) { x = (rnd() - 0.5) * 22; z = 6 - rnd() * 4.4; if (!free(x, z, 0.32)) continue; K.add(new T.IcosahedronGeometry(0.055, 0), [0xff7aa8, 0xffe14d, 0xffffff, 0xb58cf0][n % 4], x, ground(x, z) + 0.09, z); n++; }
    // a tent where the trail starts
    v.copy(way[0]); x = v.x - 0.95; z = v.z + 0.55; K.add(new T.CylinderGeometry(0.5, 0.5, 0.95, 3), function (a, b, c2) { return c2 > 0.1 ? 0xf08a3c : 0xffb45e; }, x, ground(x, z) + 0.24, z, 0, 0, PI / 2); K.cone(0.16, 0.3, 6, 0xff7a2e, x + 1.15, ground(x + 1.15, z + 0.35) + 0.14, z + 0.35); K.cone(0.09, 0.2, 6, 0xffe066, x + 1.15, ground(x + 1.15, z + 0.35) + 0.12, z + 0.42);
    scene.add(K.mesh());
    // clouds and birds
    [[-9, 6.2, -7, 1.15], [8.5, 7, -8, 1.3], [3.6, 5.5, -5.4, 0.7], [-4.4, 4.6, -3.2, 0.6], [15, 5, -9, 1.2], [-16, 5, -9, 1.2]].forEach(function (b) { var q = F.kit(); [[0, 0, 0.75], [0.8, -0.08, 0.55], [-0.8, -0.1, 0.56], [0.35, 0.36, 0.52], [-0.35, 0.28, 0.46], [1.35, -0.2, 0.33], [-1.35, -0.2, 0.33]].forEach(function (o) { q.ball(o[2], function (a, h) { return mix(0xd6e6f4, 0xffffff, (h + o[2]) / o[2]); }, o[0], o[1], 0, 1, 0.8, 0.8, 10); }); q = q.mesh(new T.MeshLambertMaterial({vertexColors: true, emissive: 0x51606c, fog: false})); q.position.set(b[0], b[1], b[2]); q.scale.setScalar(b[3]); q.userData.x = b[0]; scene.add(q); clouds.push(q); });
    for (i = 0; i < 3; i++) { g = new T.Group(); [-1, 1].forEach(function (s) { var q = F.kit(); q.plate(s < 0 ? [[0, 0], [-0.3, 0.05], [-0.02, 0.1]] : [[0, 0], [0.02, 0.1], [0.3, 0.05]], 0.02, 0x3d4a58, 0, 0, 0, -PI / 2, 0, 0); g.add(q.mesh(new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))); }); scene.add(g); birds.push(g); }
    kid = climber(); scene.add(kid.group);
    // little sparks for a finished trail
    for (i = 0; i < 14; i++) { g = new T.Mesh(new T.IcosahedronGeometry(0.075, 0), new T.MeshBasicMaterial({color: [0xffd24a, 0xff7aa8, 0x5fd0ff, 0x8be36b][i % 4]})); g.visible = false; scene.add(g); fw.push(g); }
  }
  // the climber: hat, backpack, stick. Nobody in particular.
  function climber() {
    var g = new T.Group(), K = F.kit(), legs, arm; K.cyl(0.15, 0.19, 0.36, 12, 0xe8483f, 0, 0.5, 0); K.ball(0.17, 0xe0a878, 0, 0.83, 0, 1, 1, 1, 16); K.cyl(0.27, 0.27, 0.035, 18, 0x2f6fd0, 0, 0.92, 0); K.ball(0.17, 0x2f6fd0, 0, 0.94, 0, 1, 0.85, 1, 14); [-1, 1].forEach(function (s) { K.ball(0.024, 0x20242c, s * 0.065, 0.84, 0.155, 1, 1.3, 0.6, 8); K.ball(0.026, 0xf08a7a, s * 0.105, 0.785, 0.135, 1.2, 0.8, 0.5, 8); }); K.limb([[-0.05, 0.765, 0.158], [0, 0.747, 0.165], [0.05, 0.765, 0.158]], 0.011, 0x7a3326, 6, 5);
    K.box(0.27, 0.32, 0.16, 0xf2a93b, 0, 0.53, -0.21); K.cyl(0.055, 0.055, 0.31, 8, 0x4fa36a, 0, 0.72, -0.21, 0, 0, PI / 2); K.limb([[0.15, 0.62, 0], [0.24, 0.5, 0.06], [0.2, 0.42, 0.12]], 0.045, 0xe8483f, 6, 7); g.add(K.mesh());
    legs = [-1, 1].map(function (s) { var j = F.joint(g, s * 0.085, 0.34, 0), k = F.kit(); k.cyl(0.062, 0.055, 0.28, 8, 0x3c5a8c, 0, -0.14, 0); k.box(0.11, 0.08, 0.19, 0x6b4327, 0, -0.29, 0.035); j.add(k.mesh()); return j; });
    arm = F.joint(g, -0.16, 0.62, 0); K = F.kit(); K.limb([[0, 0, 0], [-0.1, -0.12, 0.05], [-0.13, -0.17, 0.16]], 0.045, 0xe8483f, 6, 7); K.cyl(0.018, 0.018, 0.75, 6, 0x8a5a33, -0.14, -0.24, 0.18); arm.add(K.mesh()); g.scale.setScalar(1.25); return {group: g, legs: legs, arm: arm};
  }
  var OPEN = [0xe5484d, 0x3b82d6, 0xf28c28, 0x9b5de5, 0x14a3a8, 0xe85d9e];
  function flag(state, n) {
    var g = new T.Group(), K = F.kit(), locked = state === 'locked', done = state === 'done', next = state === 'next', c = done ? 0x35a853 : next ? 0xffc51f : locked ? 0x59627a : OPEN[n % OPEN.length], cloth, h = next ? 1.35 : 1.08, m, q;
    K.cyl(0.03, 0.035, h, 7, locked ? 0x565c6b : 0x7b4d2a, 0, h / 2, 0); K.ball(0.055, locked ? 0xb9bdc2 : 0xffd98a, 0, h, 0, 1, 1, 1, 8); K.cyl(0.2, 0.26, 0.08, 10, locked ? 0x98938c : 0xcdbb9c, 0, 0.03, 0); g.add(K.mesh());
    cloth = F.joint(g, 0.02, h - 0.24, 0); K = F.kit(); K.plate(locked ? [[0, -0.2], [0.24, -0.42], [0.36, -0.12], [0, 0.2]] : [[0, -0.2], [0.64, -0.2], [0.5, 0], [0.64, 0.2], [0, 0.2]], 0.03, c, 0, 0, 0);
    if (done) K.limb([[0.12, 0, 0.03], [0.21, -0.09, 0.03], [0.4, 0.11, 0.03]], 0.028, 0xffffff, 8, 6); if (next) { K.add(new T.IcosahedronGeometry(0.1, 0), 0xffffff, 0.26, 0, 0.03, 0, 0, 0, 1, 1, 0.35); K.add(new T.IcosahedronGeometry(0.1, 0), 0xffffff, 0.26, 0, 0.03, 0, 0, 0.78, 1, 1, 0.35); }
    m = K.mesh(); cloth.add(m); if (next) { q = new T.Mesh(new T.RingGeometry(0.36, 0.5, 28), new T.MeshBasicMaterial({color: 0xffd84a, transparent: true, opacity: 0.8, depthWrite: false})); q.rotation.x = -PI / 2; q.position.y = 0.13; g.add(q); g.userData.ring = q; }
    g.userData.cloth = cloth; g.userData.loose = !locked; g.scale.setScalar(1.12); return g;
  }
  function spot(i, n) { return n < 2 ? 1 : 0.055 + 0.93 * i / (n - 1); }
  var A = new T.Vector3(), B = new T.Vector3();
  function set(l) {
    var key = l.list.map(function (x) { return x.id; }).join(), same = now && now.key === key, i, n = l.list.length, more = same && l.list.some(function (x, k) { return x.state === 'done' && now.list[k].state !== 'done'; });
    flags.forEach(function (f) { S.scene.remove(f); f.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.transparent) o.material.dispose(); }); }); flags = [];
    l.list.forEach(function (x, k) { var f = flag(x.id === l.next ? 'next' : x.state, k); step(spot(k, n), A); f.position.set(A.x + 0.26, ground(A.x + 0.26, A.z - 0.16) + 0.02, A.z - 0.16); S.scene.add(f); flags.push(f); });
    i = l.list.map(function (x) { return x.id; }).indexOf(l.next); goal = i < 0 ? 1 : spot(i, n); if (!same || at < 0) at = Math.max(0, goal - 0.13); if (more) cheer = 0; now = {key: key, list: l.list, next: l.next};
  }
  function frame(t, dt) {
    if (want) { var l = want; want = null; set(l); } var i, k, f, go = goal - at;
    if (Math.abs(go) > 0.002) { k = Math.min(Math.abs(go), dt * Math.max(0.05, Math.abs(go) * 0.45)); at += go < 0 ? -k : k; walk += dt * 9; } else walk = 0;
    step(at, A); step(at + (go < -0.002 ? -0.012 : 0.012), B); kid.group.position.copy(A).y += 0.04; kid.group.position.z += 0.14; if (walk) { k = Math.atan2(B.x - A.x, B.z - A.z); kid.group.rotation.y += Math.atan2(sin(k * 1 - kid.group.rotation.y), cos(k - kid.group.rotation.y)) * Math.min(1, dt * 6); } else kid.group.rotation.y += Math.atan2(sin(0.15 - kid.group.rotation.y), cos(0.15 - kid.group.rotation.y)) * Math.min(1, dt * 4);
    kid.legs[0].rotation.x = 0.65 * sin(walk); kid.legs[1].rotation.x = -0.65 * sin(walk); kid.arm.rotation.x = walk ? 0.4 * sin(walk + 1) : (t % 6 < 1.6 ? -2.1 + 0.35 * sin(t * 12) : 0); kid.group.position.y += walk ? 0.05 * Math.abs(sin(walk)) : 0.012 * sin(t * 2.2);
    for (i = 0; i < flags.length; i++) { f = flags[i]; if (f.userData.loose) { f.userData.cloth.rotation.y = 0.28 * sin(t * 2.6 + i * 1.4); f.userData.cloth.rotation.z = 0.05 * sin(t * 3.4 + i); } if (f.userData.ring) { k = (t * 0.7) % 1; f.userData.ring.scale.setScalar(0.75 + k * 0.9); f.userData.ring.material.opacity = 0.9 * (1 - k); f.scale.setScalar(1.18 + 0.05 * sin(t * 3)); } }
    for (i = 0; i < clouds.length; i++) { f = clouds[i]; f.position.x = f.userData.x + 1.3 * sin(t * 0.06 + i * 2); } for (i = 0; i < 3; i++) { f = birds[i]; k = t * 0.22 + i * 0.35; f.position.set(cos(k) * (6 + i), 6 + 0.4 * sin(t * 0.7 + i), -3 + sin(k) * 3); f.rotation.y = -k + PI; f.children[0].rotation.z = 0.5 * sin(t * 7 + i); f.children[1].rotation.z = -0.5 * sin(t * 7 + i); }
    if (cheer < 2) { cheer += dt; for (i = 0; i < 14; i++) { k = i / 14 * PI * 2; fw[i].visible = cheer < 1.8; fw[i].position.set(kid.group.position.x + cos(k) * cheer * 1.1, kid.group.position.y + 1.3 + sin(k) * cheer * 0.8 + cheer * 1.1 - cheer * cheer * 0.9, kid.group.position.z + 0.4); fw[i].rotation.set(cheer * 5, k, 0); } }
    turn += (turnTo - turn) * Math.min(1, dt * 5); if (!drag) turnTo *= 1 - Math.min(1, dt * 0.4); k = turn + 0.05 * sin(t * 0.17); S.cam.position.set(MX + sin(k) * far, 4.3 + far * 0.13, -1.2 + cos(k) * far); S.cam.lookAt(MX, LY, -1.2); if (!ready) { ready = true; box.classList.add('on'); img.style.display = 'none'; }
  }
  var far = 16, MX = 0, LY = 2.75, drag = null, moved = 0;
  S = F.stage(cv, {fov: 28, build: build, frame: frame, fit: function (w, h) { var a = w / h; far = Math.max(19, 27 / Math.max(0.8, a)); LY = 2.75; }, off: function () { box.classList.remove('on'); box.style.display = 'none'; img.style.display = ''; }});
  if (!S) { box.style.display = 'none'; return; }
  cv.addEventListener('pointerdown', function (e) { moved = 0; drag = {x: e.clientX, y: e.clientY, a: turnTo}; }); cv.addEventListener('pointermove', function (e) { if (!drag) return; moved = Math.max(moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y)); turnTo = Math.max(-0.6, Math.min(0.6, drag.a - (e.clientX - drag.x) * 0.0035)); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { cv.addEventListener(n, function () { setTimeout(function () { drag = null; }, 0); }); });
  cv.addEventListener('click', function (e) { if (moved > 12 || !now) return; var r = cv.getBoundingClientRect(), best = -1, d = 46, i, p, q; for (i = 0; i < flags.length; i++) { p = flags[i].position; q = S.at(p.x + 0.2, p.y + 0.75, p.z); q = Math.sqrt(Math.pow(q.x - e.clientX + r.left, 2) + Math.pow(q.y - e.clientY + r.top, 2)); if (q < d) { d = q; best = i; } } if (best >= 0) { p = document.querySelector('#trails button[data-s="' + now.list[best].id + '"]'); if (p) p.click(); } });
  window.MAP3D = {show: function (list, next) { want = {list: list, next: next}; S.wake(); }, info: function () { var i = S.info(); i.flags = flags.length; i.at = at; i.goal = goal; return i; }, where: function (i) { var p = flags[i].position; return S.at(p.x + 0.2, p.y + 0.75, p.z); }, stop: function () { S.stop(); }};
  if (window.mapLook) window.MAP3D.show(window.mapLook[0], window.mapLook[1]);
})();
