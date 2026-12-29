/* Shared by the 3D games. F.kit() glues simple shapes into ONE mesh with painted corners, so a whole body part is one drawing step.
   F.figure(id, make) registers a character: see ../GAMES-3D.md, Figures. Three.js is window.THREE. No DOM, no names. */
(function () {
  var T = window.THREE, F = window.F = {figures: {}, mat: new T.MeshLambertMaterial({vertexColors: true}), flat: new T.MeshLambertMaterial({vertexColors: true, flatShading: true}), glow: new T.MeshBasicMaterial({vertexColors: true})};
  var tmp = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); };
  F.figure = function (id, make) { F.figures[id] = make; };
  F.shade = function (hex, k) { return new T.Color(hex).multiplyScalar(k).getHex(); };
  F.mix = function (a, b, k) { return new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, k))).getHex(); };
  F.kit = function () {
    var list = [], K = {};
    // color: 0xRRGGBB or fn(x, y, z, normalY) → 0xRRGGBB, in the shape's own space. sx, sy, sz stretch it.
    K.add = function (geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
      var g = geo.index ? geo.toNonIndexed() : geo.clone(), p, n, c, i, h, was = -1; Object.keys(g.attributes).forEach(function (k) { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); });
      p = g.attributes.position; n = g.attributes.normal; c = new Float32Array(p.count * 3);
      for (i = 0; i < p.count; i++) { h = typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)) : color; if (h !== was) { tmp.setHex(h); was = h; } c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); sx = sx || 1; g.applyMatrix4(m.compose(V(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), V(sx, sy || sx, sz || sx))); g.normalizeNormals(); list.push(g); return K;
    };
    K.box = function (w, h, d, color, x, y, z, rx, ry, rz) { return K.add(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); };
    K.ball = function (r, color, x, y, z, sx, sy, sz, seg) { return K.add(new T.SphereGeometry(r, seg || 14, Math.max(6, Math.round((seg || 14) * 0.7))), color, x, y, z, 0, 0, 0, sx, sy, sz); };
    K.cyl = function (r1, r2, h, sides, color, x, y, z, rx, ry, rz) { return K.add(new T.CylinderGeometry(r1, r2, h, sides), color, x, y, z, rx, ry, rz); };   // r1 top, r2 bottom
    K.cone = function (r, h, sides, color, x, y, z, rx, ry, rz) { return K.add(new T.ConeGeometry(r, h, sides), color, x, y, z, rx, ry, rz); };
    // a bent limb through points [[x, y, z], ...]; r one number, or [start, end] to taper
    K.limb = function (pts, r, color, seg, sides) {
      var cur = new T.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); })), a = r.length ? r[0] : r, b = r.length ? r[1] : r, g, p, i, j, c, k; seg = seg || 8; sides = sides || 8;
      g = new T.TubeGeometry(cur, seg, 1, sides, false); p = g.attributes.position;
      for (i = 0; i <= seg; i++) { c = cur.getPointAt(i / seg); k = a + (b - a) * i / seg; for (j = 0; j <= sides; j++) { var n = i * (sides + 1) + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k); } }
      return K.add(g, color);
    };
    // a flat shape [[x, y], ...] pulled out d deep along z, middle at z
    K.plate = function (pts, d, color, x, y, z, rx, ry, rz) { var s = new T.Shape(), g; pts.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); g = new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); return K.add(g, color, x, y, z, rx, ry, rz); };
    K.geo = function () { var g = T.mergeGeometries(list); list = []; return g; };
    K.mesh = function (mat) { return new T.Mesh(K.geo(), mat || F.mat); };
    return K;
  };
  // A part that turns around its own joint: F.joint(parent, x, y, z) → group; put meshes in it with their joint end at 0, 0, 0
  F.joint = function (parent, x, y, z) { var g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
})();
