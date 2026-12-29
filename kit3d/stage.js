/* A 3D picture inside an ordinary page: F.stage(canvas, {fov, build(scene, cam, S), frame(t, dt), fit(w, h, cam), off()}) → S, or null when this device can't.
   30 pictures a second at most; none while hidden or scrolled away; fewer dots, then fewer pictures, on a slow tablet, so buttons stay quick.
   When 3D is lost, off() runs and the page shows its flat picture again. Needs three.js and kit.js. No names, no requests. */
(function () {
  var T = window.THREE, F = window.F;
  F.stage = function (cv, o) {
    var rn, scene = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 35, 1, 0.1, 400), S = {scene: scene, cam: cam, dead: false, W: 0, H: 0}, seen = true, last = 0, t = 0, q = 0, sum = 0, n = 0, gap = 30, asked = false, STEP = [1, 0.75, 0.55];
    try { rn = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'low-power'}); } catch (e) { return null; }
    S.rn = rn; rn.debug.checkShaderErrors = false;
    function size() {
      var w = o.width ? o.width() : cv.clientWidth, h = o.height ? o.height() : cv.clientHeight, pr = Math.min(window.devicePixelRatio || 1, 1.5) * (o.zoom ? o.zoom() : 1); if (!w || !h) return false;
      pr = Math.min(pr, Math.sqrt(1300000 / (w * h))) * STEP[q]; if (w === S.W && h === S.H && Math.abs(pr - S.pr) < 0.01) return true;
      S.W = w; S.H = h; S.pr = pr; rn.setPixelRatio(pr); rn.setSize(w, h, false); cam.aspect = w / h; if (o.fit) o.fit(w, h, cam); cam.updateProjectionMatrix(); return true;
    }
    function draw(now) {
      asked = false; if (S.dead) return; if (document.hidden || !seen) { last = 0; return; }
      ask(); if (last && now - last < gap) return; var d = last ? now - last : 33; last = now; if (!size()) return;
      if (d < 1500) { sum += d; if (++n >= 30) { d = sum / n; sum = n = 0; if (d > 60 && q < 2) q++; else if (d > 110 && gap < 200) gap = 240; d = 33; } }      // a tablet that can't keep up gets a calmer picture
      d = Math.min(d, 100) / 1000; t += d; try { o.frame(t, d); rn.render(scene, cam); } catch (e) { S.stop(); if (window.console) console.error(e); return; } S.drawn = (S.drawn || 0) + 1;
    }
    function ask() { if (!asked && !S.dead) { asked = true; requestAnimationFrame(draw); } }
    S.stop = function () { if (S.dead) return; S.dead = true; if (o.off) o.off(); };
    S.wake = ask; S.info = function () { return {calls: rn.info.render.calls, triangles: rn.info.render.triangles, geometries: rn.info.memory.geometries, step: q, gap: gap, drawn: S.drawn || 0}; };
    // where a point of the scene is on the canvas, in the canvas's own px
    var v = new T.Vector3(); S.at = function (x, y, z) { v.set(x, y, z).project(cam); return {x: (v.x + 1) / 2 * S.W, y: (1 - v.y) / 2 * S.H}; };
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.stop(); });
    document.addEventListener('visibilitychange', ask); window.addEventListener('resize', ask);
    if (window.IntersectionObserver) new IntersectionObserver(function (l) { seen = l[l.length - 1].isIntersecting; if (seen) ask(); }).observe(cv);
    o.build(scene, cam, S); ask(); return S;
  };
  // sky, ground and sun light for painted corners
  F.light = function (scene, sky, ground, k, x, y, z, sun) { var h = new T.HemisphereLight(sky, ground, k), d = new T.DirectionalLight(0xffffff, sun === undefined ? 1.6 : sun); d.position.set(x, y, z); scene.add(h, d); };
  // the same numbers every time
  F.dice = function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
})();
