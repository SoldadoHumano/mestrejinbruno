/* Novidades: vídeos do YouTube e lives da Twitch vindos do CDN, com filtros e busca */
(function () {
  'use strict';

  var PAGE = 12;

  // Categorias deduzidas pelo título do vídeo
  var CATEGORIES = [
    ['Sorteio', /sorteio|giveaway|ganhe/i, 'Sorteios'],
    ['Review', /review|teste|testamos|unboxing|vale a pena|comprei/i, 'Reviews'],
    ['Tutorial', /como |tutorial|passo a passo/i, 'Tutoriais'],
    ['Gameplay', /efootball|ranqueada|gameplay|partida|jogabilidade/i, 'Gameplay']
  ];
  function tagsFor(title) {
    return CATEGORIES.filter(function (c) { return c[1].test(title); }).map(function (c) { return c[0]; });
  }

  var feed = document.getElementById('feed');
  var chipsEl = document.getElementById('chips');
  var searchEl = document.getElementById('search');
  var moreBtn = document.getElementById('more');

  var state = { tab: 'videos', filter: 'all', q: '', shown: PAGE };
  var data = { videos: null, lives: null };

  function normalize(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  function filtered() {
    var list = data[state.tab] || [];
    var q = normalize(state.q);
    return list.filter(function (v) {
      if (state.filter !== 'all') {
        if (state.filter.indexOf('ch:') === 0) { if (v.channel_id !== state.filter.slice(3)) return false; }
        else if ((v._tags || []).indexOf(state.filter) < 0) return false;
      }
      return !q || normalize(v.title).indexOf(q) >= 0;
    });
  }

  function renderChips() {
    var list = data[state.tab] || [];
    var chips = [['all', 'Todos', list.length]];
    if (state.tab === 'videos') {
      var channels = {};
      list.forEach(function (v) { if (v.channel_id) channels[v.channel_id] = channels[v.channel_id] || { t: v.channel_title, n: 0 }; if (v.channel_id) channels[v.channel_id].n++; });
      var ids = Object.keys(channels);
      if (ids.length > 1) ids.forEach(function (id) { chips.push(['ch:' + id, channels[id].t, channels[id].n]); });
      CATEGORIES.forEach(function (c) {
        var n = list.filter(function (v) { return (v._tags || []).indexOf(c[0]) >= 0; }).length;
        if (n) chips.push([c[0], c[2], n]);
      });
    }
    chipsEl.innerHTML = chips.map(function (c) {
      return '<button class="chip' + (state.filter === c[0] ? ' is-active' : '') + '" data-filter="' + MJB.esc(c[0]) + '">' +
        MJB.esc(c[1]) + ' <span class="count">' + c[2] + '</span></button>';
    }).join('');
  }

  function render() {
    if (data[state.tab] === null) { feed.innerHTML = MJB.skeletons(6); moreBtn.hidden = true; return; }
    var list = filtered();
    if (!list.length) {
      var src = state.tab === 'videos'
        ? ['fab fa-youtube', 'https://youtube.com/@MestreJinBruno', 'Abrir YouTube']
        : ['fab fa-twitch', 'https://twitch.tv/mestrejinbruno/videos', 'Abrir Twitch'];
      feed.innerHTML = '<div class="empty"><i class="' + src[0] + '"></i><h3>Nada por aqui</h3>' +
        '<p>' + (state.q ? 'Nenhum resultado para “' + MJB.esc(state.q) + '”. Tente outra palavra.' : 'Ainda não há conteúdo para mostrar aqui.') + '</p>' +
        '<a class="btn btn-primary" href="' + src[1] + '" target="_blank" rel="noopener">' + src[2] + '</a></div>';
      moreBtn.hidden = true;
      return;
    }
    var source = state.tab === 'videos' ? 'youtube' : 'twitch';
    feed.innerHTML = list.slice(0, state.shown).map(function (v) {
      return MJB.videoCard(v, source);
    }).join('');
    moreBtn.hidden = list.length <= state.shown;
    MJB.reveal(feed);
  }

  function setTab(tab) {
    state.tab = tab; state.filter = 'all'; state.shown = PAGE;
    document.querySelectorAll('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    if (history.replaceState) history.replaceState(null, '', tab === 'lives' ? '#lives' : location.pathname + location.search);
    load(tab);
    renderChips();
    render();
  }

  function load(tab) {
    if (data[tab] !== null) return;
    var p = tab === 'videos'
      ? MJB.youtube({ limit: 50 }).then(function (list) {
          if (!list.length) throw new Error('vazio');
          return list;
        }).catch(function () { return MJB.LEGACY_VIDEOS.slice(); })
      : MJB.twitch({ limit: 100 }).then(function (d) { return d.vods; }).catch(function () { return []; });
    p.then(function (list) {
      list.forEach(function (v) { v._tags = tab === 'videos' ? tagsFor(v.title) : []; });
      data[tab] = list;
      if (state.tab === tab) { renderChips(); render(); }
    });
  }

  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { if (b.getAttribute('data-tab') !== state.tab) setTab(b.getAttribute('data-tab')); });
  });
  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    state.filter = b.getAttribute('data-filter'); state.shown = PAGE;
    renderChips(); render();
  });
  var t;
  searchEl.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(function () { state.q = searchEl.value.trim(); state.shown = PAGE; render(); }, 150);
  });
  moreBtn.addEventListener('click', function () { state.shown += PAGE; render(); });

  setTab(location.hash === '#lives' ? 'lives' : 'videos');
})();
