/* ===== Your contact details: fill these in ===== */
var CONTACT = { email: '', github: '', linkedin: '', instagram: '' };

/* theme is applied before the page draws */
(function () {
  var root = document.documentElement, saved = null;
  root.classList.add('js');
  try {
    saved = localStorage.getItem('theme');
    if (sessionStorage.getItem('seen')) root.classList.add('seen');   // intro plays once per visit
    sessionStorage.setItem('seen', '1');
  } catch (e) {}
  root.dataset.theme = saved || 'light';
})();

document.addEventListener('DOMContentLoaded', function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* theme: circular reveal where the browser supports it */
  var themeBtn = $('#theme');
  function paintButton() {
    var dark = root.dataset.theme === 'dark';
    themeBtn.textContent = dark ? '☀' : '☾';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  themeBtn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    var apply = function () { root.dataset.theme = next; paintButton(); };
    store.set('theme', next);
    if (!document.startViewTransition || still) return apply();
    var r = themeBtn.getBoundingClientRect(), x = r.left + 22, y = r.top + 22;
    document.startViewTransition(apply).ready.then(function () {
      root.animate(
        { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(150% at ' + x + 'px ' + y + 'px)'] },
        { duration: 600, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {});
  });
  paintButton();

  /* mobile menu */
  var menu = $('#menu'), nav = $('#nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? '✕' : '☰';
  }
  menu.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  /* contact links from config.js */
  var c = CONTACT;
  $$('[data-contact]').forEach(function (el) {
    var k = el.getAttribute('data-contact'), v = c[k];
    if (!v) return;
    var a = document.createElement('a');
    a.href = k === 'email' ? 'mailto:' + v : v;
    a.textContent = k === 'email' ? v : 'View profile ↗';
    if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    el.textContent = ''; el.appendChild(a);
  });

  /* word-by-word quote */
  var words = [];
  $$('.quote').forEach(function (q) {
    q.innerHTML = q.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    words = words.concat($$('.w', q));
  });

  /* reveal on scroll, with stagger */
  var targets = $$('.reveal, figure.wipe');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', (i % 4) * 0.08 + 's');
      // a fully clipped element never counts as intersecting, so watch its parent for wipes
      if (el.matches('figure.wipe')) {
        new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { el.classList.add('in'); o.disconnect(); } }).observe(el.parentNode);
      } else io.observe(el);
    });
  } else targets.forEach(function (el) { el.classList.add('in'); });

  /* count up */
  $$('[data-count]').forEach(function (el) {
    var end = +el.getAttribute('data-count'), t0;
    if (still) return;
    requestAnimationFrame(function step(t) {
      t0 = t0 || t;
      var p = Math.min((t - t0) / 1200, 1);
      el.textContent = Math.round(end * p);
      if (p < 1) requestAnimationFrame(step);
    });
  });

  /* scroll-linked: progress bar, parallax, timeline, quote */
  var bar = $('#progress'), line = $('.timeline'), queued = false;
  function onScroll() {
    queued = false;
    var h = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
    if (line) {
      var r = line.getBoundingClientRect();
      line.style.setProperty('--fill', Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / r.height)) * 100 + '%');
    }
    words.forEach(function (w) { w.classList.toggle('on', w.getBoundingClientRect().top < innerHeight * 0.78); });
    if (!still) $$('[data-parallax]').forEach(function (img) {
      var r = img.parentNode.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
      img.style.setProperty('--py', (-p * r.height * 0.18) + 'px');
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  /* desktop: tilting previews */
  if (fine && !still) {
    $$('.shot').forEach(function (s) {
      s.addEventListener('pointermove', function (e) {
        var r = s.getBoundingClientRect();
        s.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 8 + 'deg');
        s.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
      });
      s.addEventListener('pointerleave', function () { s.style.removeProperty('--rx'); s.style.removeProperty('--ry'); });
    });
  }

  /* header turns solid after scrolling; a link can preselect the inquiry type */
  var head = $('.top');
  var solid = function () { head.classList.toggle('scrolled', scrollY > 40); };
  addEventListener('scroll', solid, { passive: true }); solid();
  var topic = new URLSearchParams(location.search).get('topic');
  $$('input[name=topic]').forEach(function (i) { if (i.value === topic) i.checked = true; });

  /* contact form: opens the visitor's email app */
  var form = $('#contact-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, status = $('#form-status');
    if (!CONTACT.email) { status.textContent = 'The email address has not been added yet, so nothing was sent.'; return; }
    location.href = 'mailto:' + CONTACT.email +
      '?subject=' + encodeURIComponent('[' + f.topic.value + '] ' + f.subject.value) +
      '&body=' + encodeURIComponent(f.message.value + '\n\nFrom: ' + f.name.value + ' (' + f.email.value + ')');
    status.textContent = 'Your email app should open. Press send there to finish.';
  });
});
