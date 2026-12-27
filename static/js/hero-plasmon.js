/* Home hero: light reaches the nanoparticle, the induced density appears from the poles and stays.
   Layers (same framing, background-size: cover): scene-dark (resting particle), scene-lit (with the light, revealed by
   a moving mask), density (the group's computed induced density, cut out, revealed on a 2D canvas).
   growth.bin: 435x453 bytes, amplitude at which each point of the density appears.
   No WebGL. With "reduced motion", or if anything goes wrong, the final frame (scene-final) is shown directly. */
(function () {
  var box = document.querySelector('.hm-hero-bg'); if (!box) return;
  var DIR = '/img/hero/', START = 1.0, TRAVEL = 0.9, GROW = 3.2, END = START + TRAVEL + GROW + 0.2;   // seconds
  var SW = 1536, SH = 1024, X0 = 478, Y0 = 230, CW = 580, CH = 604, MW = 435, MH = 453;               // scene units, density box, map
  var CENTRE = 1068.8;                                       // scene centre along the beam, from the beam origin (-69,49)
  var lit, cv, ctx, src, mask, shade, mctx, sctx, mdat, sdat, map, den, k, W, H, clock = 0, done = false;

  function finish() {
    if (done) return; done = true;
    box.style.backgroundImage = 'url(' + DIR + 'scene-final.webp)';
    if (lit) lit.remove(); if (cv) cv.remove();
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();

  function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function image(name) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = DIR + name; });
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function size() {
    W = box.clientWidth; H = box.clientHeight; k = Math.max(W / SW, H / SH);
    var r = Math.min(window.devicePixelRatio || 1, 2), z = den.naturalWidth / CW;
    var w = Math.round(Math.min(CW * k * r, CW * z)), h = Math.round(w * CH / CW);
    cv.width = w; cv.height = h; src = canvas(w, h);
    var c = src.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.drawImage(den, 0, 0, w, h);
    cv.style.cssText = 'position:absolute;left:' + (W / 2 + (X0 - SW / 2) * k) + 'px;top:' + (H / 2 + (Y0 - SH / 2) * k) + 'px;width:' + CW * k + 'px;height:' + CH * k + 'px';
  }
  function draw(t) {
    // light front, moving along the beam (30 degrees below the horizontal)
    var L = W * 0.86603 + H * 0.5;                           // length of a CSS gradient line at 120deg
    var head = (130 + 780 * (t - START) / TRAVEL - CENTRE) * k + L / 2;
    var g = 'linear-gradient(120deg,#000 ' + (head - 120 * k) + 'px,transparent ' + (head + 40 * k) + 'px)';
    lit.style.webkitMaskImage = g; lit.style.maskImage = g; lit.style.visibility = 'visible';
    // density: each point appears when the amplitude passes its own threshold
    var a = 1.15 * ss(0, GROW, t - START - TRAVEL), A = new Uint8ClampedArray(256), B = new Uint8ClampedArray(256), i, m;
    ctx.clearRect(0, 0, cv.width, cv.height); if (a <= 0) return;
    for (i = 0; i < 256; i++) { m = i / 255; A[i] = 255 * ss(m - 0.05, m + 0.07, a); B[i] = 140 * (1 - ss(m - 0.02, m + 0.24, a)); }
    for (i = 0; i < map.length; i++) { mdat.data[4 * i + 3] = A[map[i]]; sdat.data[4 * i + 3] = B[map[i]]; }
    mctx.putImageData(mdat, 0, 0); sctx.putImageData(sdat, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(shade, 0, 0, cv.width, cv.height);         // darker border of the growing lobes
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0, cv.width, cv.height);
  }

  Promise.all([image('scene-dark.webp'), image('scene-lit.webp'), image('density.webp'),
    fetch(DIR + 'growth.bin').then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); })]).then(function (f) {
    den = f[2]; map = new Uint8Array(f[3]); if (map.length !== MW * MH) throw 'growth.bin';
    lit = document.createElement('div');
    lit.style.cssText = 'position:absolute;inset:0;visibility:hidden;background:url(' + DIR + 'scene-lit.webp) center/cover';
    cv = canvas(1, 1); ctx = cv.getContext('2d');
    mask = canvas(MW, MH); mctx = mask.getContext('2d'); mdat = mctx.createImageData(MW, MH);
    shade = canvas(MW, MH); sctx = shade.getContext('2d'); sdat = sctx.createImageData(MW, MH);
    size(); draw(0); box.appendChild(lit); box.appendChild(cv);
    window.addEventListener('resize', function () { if (!done) { size(); draw(clock); } });
    if (window.__heroT !== undefined) { clock = window.__heroT; return draw(clock); }   // frozen frame, for tests
    var last = 0;
    requestAnimationFrame(function tick(now) {
      try {
        if (last) clock = Math.min(END, clock + Math.min(0.1, (now - last) / 1000));
        last = now; draw(clock);
        if (clock < END) requestAnimationFrame(tick);         // stops by itself on the final frame
      } catch (e) { finish(); }
    });
  }).catch(finish);
})();
