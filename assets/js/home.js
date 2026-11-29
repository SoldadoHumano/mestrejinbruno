/* Página inicial: digitação, relógio, agenda, card de live, vídeos e VODs do CDN */
(function () {
  'use strict';

  var TZ = 'America/Sao_Paulo';
  var DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  // dia da semana (0=dom) -> [início, fim] em horas, horário de Brasília
  var SCHEDULE = { 1: [15, 17], 2: [15, 17], 3: [15, 17], 4: [15, 17], 5: [15, 17], 6: [15, 17] };

  /** Data/hora "agora" em Brasília, independente do fuso do visitante. */
  function brNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TZ, hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { day: wd, h: Number(o.hour) % 24, m: Number(o.minute), s: Number(o.second) };
  }

  // ---- Digitação ----
  var phrases = [
    'Jogos ao vivo todos os dias!',
    'Transmissões interativas com viewers',
    'Junte-se à nossa comunidade incrível',
    'Novo conteúdo em cada transmissão',
    'Vamos nos divertir juntos!'
  ];
  var typingEl = document.getElementById('typing');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typingEl && !reduced) {
    var pi = 0, ci = phrases[0].length, deleting = true;
    (function tick() {
      var full = phrases[pi];
      ci += deleting ? -1 : 1;
      typingEl.textContent = full.slice(0, ci);
      var delay = deleting ? 35 : 65;
      if (!deleting && ci === full.length) { deleting = true; delay = 2200; }
      else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 400; }
      setTimeout(tick, delay);
    })();
  }

  // ---- Relógio de Brasília ----
  var clock = document.getElementById('brasil-time');
  function pad(n) { return String(n).padStart(2, '0'); }
  function renderClock() {
    var n = brNow();
    if (clock) clock.textContent = pad(n.h) + ':' + pad(n.m) + ':' + pad(n.s);
  }
  renderClock();
  setInterval(renderClock, 1000);

  // ---- Destaque do dia atual na agenda ----
  var today = brNow().day;
  var todayCard = document.querySelector('.day[data-day="' + today + '"]');
  if (todayCard) {
    todayCard.classList.add('is-today');
    var top = todayCard.querySelector('.day-top');
    top.insertAdjacentHTML('beforeend', '<span class="badge badge-live">Hoje</span>');
  }

  /** Próxima live segundo a agenda. */
  function nextSlot() {
    var n = brNow();
    for (var i = 0; i < 8; i++) {
      var d = (n.day + i) % 7;
      var slot = SCHEDULE[d];
      if (!slot) continue;
      if (i === 0 && n.h >= slot[1]) continue; // já acabou hoje
      var when = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DAYS[d];
      return { when: when, start: slot[0], end: slot[1], now: i === 0 && n.h >= slot[0] };
    }
    return null;
  }

  // ---- Card de live ----
  var card = document.getElementById('live-card');
  function renderOffline() {
    var s = nextSlot();
    document.getElementById('live-label').innerHTML = '<i class="far fa-calendar"></i> Próxima live';
    document.getElementById('live-title').textContent = s ? s.when + ', ' + pad(s.start) + ':00' : 'Em breve';
    document.getElementById('live-sub').textContent = s && s.now
      ? 'Está no horário — a live deve começar a qualquer momento.'
      : 'Horário de Brasília · ' + (s ? pad(s.start) + ':00 às ' + pad(s.end) + ':00' : 'acompanhe as redes');
    var btn = document.getElementById('live-btn');
    btn.innerHTML = '<i class="fab fa-twitch"></i> Seguir na Twitch';
  }
  function renderLive(live) {
    card.classList.add('is-live');
    var img = document.getElementById('live-thumb');
    img.src = MJB.twitchThumb(live.thumbnail) + '?t=' + Date.now();
    img.onerror = function () { this.onerror = null; this.src = '/assets/img/GeneralImages/copa-clubista.webp'; };
    document.getElementById('live-label').innerHTML = '<span class="badge badge-live">Ao vivo</span> <span>' + MJB.compact(live.viewers) + ' assistindo</span>';
    document.getElementById('live-title').textContent = live.title || 'Ao vivo agora';
    document.getElementById('live-sub').textContent = (live.game ? live.game + ' · ' : '') + 'começou ' + MJB.timeAgo(live.started_at);
    var btn = document.getElementById('live-btn');
    btn.href = MJB.safeUrl(live.url) === '#' ? 'https://twitch.tv/mestrejinbruno' : live.url;
    btn.innerHTML = '<i class="fas fa-play"></i> Assistir agora';
    btn.setAttribute('data-track-source', 'twitch');
    btn.setAttribute('data-track-id', 'live');
  }
  renderOffline();
  document.addEventListener('mjb:live', function (e) {
    if (e.detail && e.detail.live) renderLive(e.detail.live);
    renderVods(e.detail);
  });

  // ---- Últimos vídeos (YouTube) ----
  var videosEl = document.getElementById('home-videos');
  videosEl.innerHTML = MJB.skeletons(6);
  MJB.youtube({ limit: 6 }).catch(function () { return []; }).then(function (list) {
    // Enquanto o CDN não tiver vídeos (ou estiver fora), mostra os vídeos antigos do canal
    if (!list.length) list = MJB.LEGACY_VIDEOS.slice(0, 6);
    videosEl.innerHTML = list.map(function (v) { return MJB.videoCard(v, 'youtube'); }).join('');
    MJB.reveal(videosEl);
  }).catch(function () {
    videosEl.innerHTML =
      '<div class="empty"><i class="fab fa-youtube"></i><h3>Assista no YouTube</h3>' +
      '<p>Não conseguimos carregar os vídeos agora. Confira tudo direto no canal.</p>' +
      '<a class="btn btn-primary" href="https://youtube.com/@MestreJinBruno" target="_blank" rel="noopener">Abrir canal</a></div>';
  });

  // ---- Discord (CDN): resumo; a lista completa fica em /discord/ ----
  var DC_MAX = 9;
  function renderDiscord(d) {
    var section = document.getElementById('discord');
    var el = document.getElementById('discord-card');
    if (!d || !section || !el) return;
    var members = Array.isArray(d.members) ? d.members : [];
    var extra = members.length > DC_MAX
      ? '<li><a class="dc-more" href="/discord/">+' + (members.length - DC_MAX) + ' online <i class="fas fa-arrow-right"></i></a></li>' : '';
    var right = d.widget && members.length
      ? '<h3 class="dc-title">Online agora</h3><ul class="dc-members">' + members.slice(0, DC_MAX).map(MJB.dc.memberItem).join('') + extra + '</ul>'
      : '<div class="dc-empty"><i class="fab fa-discord"></i><p>Entre no servidor para ver quem está por lá.</p></div>';
    el.innerHTML = MJB.dc.serverCard(d) + '<div class="dc-side">' + right + '</div>';
    section.hidden = false;
    MJB.reveal(section);
  }
  MJB.discord().then(renderDiscord).catch(function () {});

  // ---- Lives passadas (Twitch) ----
  function renderVods(d) {
    var section = document.getElementById('lives');
    var vods = d && d.vods ? d.vods.slice(0, 3) : [];
    if (!vods.length) return;
    var el = document.getElementById('home-vods');
    el.innerHTML = vods.map(function (v) { return MJB.videoCard(v, 'twitch'); }).join('');
    section.hidden = false;
    MJB.reveal(section);
  }
})();
