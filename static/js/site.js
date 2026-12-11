// Mobile menu toggle
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.mainnav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();

// Image carousels (auto-advance, with dots)
document.querySelectorAll('.gs-carousel').forEach(function (car) {
  var imgs = car.querySelectorAll('img');
  if (!imgs.length) return;
  var dots = document.createElement('div');
  dots.className = 'dots';
  var i = 0, timer;
  function show(n) {
    imgs[i].classList.remove('on');
    dots.children[i].classList.remove('on');
    i = (n + imgs.length) % imgs.length;
    imgs[i].classList.add('on');
    dots.children[i].classList.add('on');
  }
  imgs.forEach(function (_, k) {
    var b = document.createElement('button');
    b.setAttribute('aria-label', 'Image ' + (k + 1));
    b.addEventListener('click', function () { show(k); restart(); });
    dots.appendChild(b);
  });
  car.appendChild(dots);
  imgs[0].classList.add('on');
  dots.children[0].classList.add('on');
  function restart() {
    clearInterval(timer);
    timer = setInterval(function () { show(i + 1); }, 5000);
  }
  if (imgs.length > 1) restart();
});

// Carousels (home: research areas, news): several cards visible, arrows, dots (no autoplay)
var AUTOPLAY = false;
document.querySelectorAll('.carousel').forEach(function (box) {
  var track = box.querySelector('.nc-track');
  if (!track) return;
  var cards = track.querySelectorAll('.nc-card');
  var dotsBox = box.querySelector('.nc-dots');
  var prev = box.querySelector('.nc-prev');
  var next = box.querySelector('.nc-next');
  var timer, paused = false;

  function step() { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth; }
  function perView() { return Math.max(1, Math.round(track.clientWidth / step())); }
  function index() { return Math.round(track.scrollLeft / step()); }
  function maxIndex() { return Math.max(0, cards.length - perView()); }
  function go(i) {
    if (i > maxIndex()) i = 0;
    if (i < 0) i = maxIndex();
    track.scrollTo({ left: i * step(), behavior: 'smooth' });
  }
  function buildDots() {
    if (!dotsBox) return;
    dotsBox.innerHTML = '';
    for (var i = 0; i <= maxIndex(); i++) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', 'Go to item ' + (i + 1));
      (function (k) { b.addEventListener('click', function () { go(k); restart(); }); })(i);
      dotsBox.appendChild(b);
    }
    markDot();
  }
  function markDot() {
    if (!dotsBox) return;
    var k = Math.min(index(), maxIndex());
    Array.prototype.forEach.call(dotsBox.children, function (d, j) { d.classList.toggle('on', j === k); });
  }
  function restart() {
    clearInterval(timer);
    if (!AUTOPLAY) return;  // autoplay switched off on 11/12/2026 (user's choice); arrows, dots and swipe remain
    timer = setInterval(function () { if (!paused) go(index() + 1); }, 4500);
  }
  if (prev) prev.addEventListener('click', function () { go(index() - 1); restart(); });
  if (next) next.addEventListener('click', function () { go(index() + 1); restart(); });
  track.addEventListener('mouseenter', function () { paused = true; });
  track.addEventListener('mouseleave', function () { paused = false; });
  track.addEventListener('focusin', function () { paused = true; });
  track.addEventListener('focusout', function () { paused = false; });
  track.addEventListener('touchstart', function () { paused = true; }, { passive: true });
  track.addEventListener('scroll', function () { window.requestAnimationFrame(markDot); });
  window.addEventListener('resize', buildDots);
  buildDots();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) restart();
});

// Research page: highlight the area currently on screen in the sticky strip
(function () {
  var links = document.querySelectorAll('.rs-strip a[data-spy]');
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.dataset.spy] = a; });
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('on'); });
      var a = byId[e.target.id];
      if (a) { a.classList.add('on'); a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
})();

// News page: category filter, search, and opening the right year for #anchors
(function () {
  var list = document.querySelector('.nw-list');
  if (!list) return;
  var items = list.querySelectorAll('.nw-item');
  var years = list.querySelectorAll('.nw-year');
  var chips = document.querySelectorAll('.nw-chips button');
  var search = document.querySelector('.nw-search');
  var empty = list.querySelector('.nw-empty');
  var cat = '';
  var defaultOpen = Array.prototype.map.call(years, function (y) { return y.open; });

  function apply() {
    var q = (search.value || '').trim().toLowerCase();
    var filtering = q || cat;
    var shown = 0;
    items.forEach(function (it) {
      var ok = (!cat || (' ' + it.dataset.cat + ' ').indexOf(' ' + cat + ' ') !== -1) && (!q || it.textContent.toLowerCase().indexOf(q) !== -1);
      it.hidden = !ok;
      if (ok) shown++;
    });
    years.forEach(function (y, k) {
      var n = y.querySelectorAll('.nw-item:not([hidden])').length;
      y.hidden = n === 0;
      var c = y.querySelector('.nw-c'); c.textContent = n + ' ' + (c.dataset.label || 'news');
      y.open = filtering ? true : defaultOpen[k];
    });
    empty.hidden = shown !== 0;
  }
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('on'); });
      b.classList.add('on');
      cat = b.dataset.cat;
      apply();
    });
  });
  search.addEventListener('input', apply);

  function openHash() {
    if (!location.hash) return;
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el) return;
    var d = el.closest('details');
    if (d && !d.open) d.open = true;
    setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  }
  window.addEventListener('hashchange', openHash);
  openHash();
  var qa = new URLSearchParams(location.search).get('area');
  if (qa) { var b = document.querySelector('.nw-chips button[data-cat="' + qa + '"]'); if (b) b.click(); }
})();

// Area pages: bring the current area into view in the horizontal strip
(function () {
  var on = document.querySelector('.rs-strip a.on');
  if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) {
    on.parentNode.scrollLeft = on.offsetLeft - (on.parentNode.clientWidth - on.offsetWidth) / 2;
  }
})();

/* Collaboration map on the Research page (Leaflet, loaded only there). */
window.addEventListener('load', function () {
  var el = document.getElementById('collab-map');
  if (!el || !window.L) return;
  var pts = JSON.parse(el.getAttribute('data-points') || '[]');
  var map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, zoomSnap: 0.25 });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>'); // default prefix shows a flag
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors', maxZoom: 16
  }).addTo(map);
  var groups = {};
  pts.forEach(function (p) {
    var k = p.lat + ',' + p.lon;
    (groups[k] = groups[k] || { lat: p.lat, lon: p.lon, place: p.place, items: [] }).items.push(p);
  });
  var home = { lat: 41.8540, lon: 12.6040 };
  var bounds = [];
  Object.keys(groups).forEach(function (k) {
    var g = groups[k];
    var isHome = Math.abs(g.lat - home.lat) < 1e-3 && Math.abs(g.lon - home.lon) < 1e-3;
    var m = L.circleMarker([g.lat, g.lon], {
      radius: isHome ? 9 : 6 + Math.min(g.items.length, 4), weight: 2,
      color: '#fff', fillColor: isHome ? '#2a2e52' : '#d6a531', fillOpacity: 1
    }).addTo(map);
    var html = '<strong>' + g.place + '</strong>' + (isHome ? '<br><em>Giovannini Lab</em>' : '') +
      g.items.map(function (p) { return '<br>' + p.name + ' · ' + p.inst; }).join('');
    m.bindPopup(html);
    m.bindTooltip(g.place, { direction: 'top', offset: [0, -6] });
    bounds.push([g.lat, g.lon]);
  });
  map.fitBounds(bounds, { padding: [30, 30] });
});

/* Contact map (Leaflet, same style as the collaboration map). */
window.addEventListener('load', function () {
  var el = document.getElementById('contact-map');
  if (!el || !window.L) return;
  var lat = parseFloat(el.dataset.lat), lon = parseFloat(el.dataset.lon);
  var map = L.map(el, { scrollWheelZoom: false }).setView([lat, lon], 14);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>'); // default prefix shows a flag
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors', maxZoom: 16
  }).addTo(map);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }).addTo(map);
  L.circleMarker([lat, lon], { radius: 13, weight: 0, fillColor: '#d6a531', fillOpacity: .35 }).addTo(map);
  L.circleMarker([lat, lon], { radius: 8, weight: 3, color: '#fff', fillColor: '#2a2e52', fillOpacity: 1 })
    .addTo(map).bindPopup('<strong>Giovannini Lab</strong><br>' + (el.dataset.label || '')).openPopup();
});
