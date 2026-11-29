/* =========================================================
   Comportamento comum a todas as páginas
   ========================================================= */
(function () {
  'use strict';

  // ---- Visita (métrica) ----
  MJB.track({ t: 'view' });

  // ---- Nav: sombra ao rolar ----
  var nav = document.querySelector('.nav');
  function onScroll() { if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- Menu mobile ----
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('mobile-menu');
  function setMenu(open) {
    if (!menu || !toggle) return;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = open ? '<i class="fas fa-xmark"></i>' : '<i class="fas fa-bars"></i>';
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1024) setMenu(false); });

  // ---- Animação de entrada ----
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.05 }) : null;

  MJB.reveal = function (root) {
    (root || document).querySelectorAll('.reveal:not(.is-visible)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('is-visible');
    });
  };
  MJB.reveal();

  // ---- Ano no rodapé ----
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---- Status ao vivo (botão do topo / menu) ----
  var pills = document.querySelectorAll('[data-live-pill]');
  function updateLive() {
    MJB.twitch().then(function (d) {
      pills.forEach(function (p) {
        var label = p.querySelector('[data-live-label]');
        var viewers = p.querySelector('[data-live-viewers]');
        p.classList.toggle('is-live', !!d.live);
        if (label) label.textContent = d.live ? 'Ao vivo' : 'Offline';
        if (viewers) viewers.textContent = d.live ? '· ' + MJB.compact(d.live.viewers) : '';
        if (d.live) p.title = d.live.title + (d.live.game ? ' — ' + d.live.game : '');
      });
      document.dispatchEvent(new CustomEvent('mjb:live', { detail: d }));
    }).catch(function () {
      pills.forEach(function (p) {
        var label = p.querySelector('[data-live-label]');
        if (label) label.textContent = 'Twitch';
      });
      document.dispatchEvent(new CustomEvent('mjb:live', { detail: null }));
    });
  }
  updateLive();
})();
