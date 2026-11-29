/* Página /discord/: servidor, canais de voz e lista completa de quem está online (atualiza a cada minuto). */
(function () {
  'use strict';

  var esc = MJB.esc;
  var REFRESH = 60 * 1000;
  var FILTERS = [
    { id: 'all', label: 'Todos', test: function () { return true; } },
    { id: 'online', label: 'Online', test: function (m) { return MJB.dc.status(m) === 'online'; } },
    { id: 'idle', label: 'Ausente', test: function (m) { return MJB.dc.status(m) === 'idle'; } },
    { id: 'dnd', label: 'Não perturbe', test: function (m) { return MJB.dc.status(m) === 'dnd'; } },
    { id: 'playing', label: 'Jogando', test: function (m) { return !!m.activity; } },
    { id: 'voice', label: 'Em call', test: function (m) { return !!m.voice; } }
  ];
  var ORDER = { online: 0, idle: 1, dnd: 2 };

  var page = document.getElementById('dc-page');
  var serverEl = document.getElementById('dc-server');
  var voiceBox = document.getElementById('dc-voice-box');
  var voiceEl = document.getElementById('dc-voice');
  var chipsEl = document.getElementById('dc-chips');
  var listEl = document.getElementById('dc-members');
  var searchEl = document.getElementById('dc-search');
  var updatedEl = document.getElementById('dc-updated');

  var data = null;
  var filter = 'all';
  var query = '';

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  function members() {
    var list = data && Array.isArray(data.members) ? data.members.slice() : [];
    // Em call primeiro, depois jogando, depois por status e nome.
    return list.sort(function (a, b) {
      return (!!b.voice - !!a.voice) || (!!b.activity - !!a.activity) ||
        (ORDER[MJB.dc.status(a)] - ORDER[MJB.dc.status(b)]) ||
        String(a.name).localeCompare(String(b.name), 'pt-BR', { sensitivity: 'base' });
    });
  }

  function renderChips() {
    var all = members();
    chipsEl.innerHTML = FILTERS.map(function (f) {
      var n = all.filter(f.test).length;
      if (f.id !== 'all' && !n) return '';
      return '<button class="chip' + (f.id === filter ? ' is-active' : '') + '" type="button" data-filter="' + f.id + '" aria-pressed="' + (f.id === filter) + '">' +
        esc(f.label) + ' <span class="count">' + n + '</span></button>';
    }).join('');
  }

  function renderList() {
    if (!data.widget) {
      listEl.innerHTML = '<li class="empty"><i class="fab fa-discord"></i><h3>Lista indisponível</h3>' +
        '<p>O servidor não está mostrando quem está online agora. Entre para ver a galera.</p></li>';
      return;
    }
    var f = FILTERS.filter(function (x) { return x.id === filter; })[0] || FILTERS[0];
    var q = norm(query);
    var list = members().filter(function (m) {
      return f.test(m) && (!q || norm(m.name).indexOf(q) !== -1 || norm(m.activity).indexOf(q) !== -1);
    });
    listEl.innerHTML = list.length
      ? list.map(MJB.dc.memberItem).join('')
      : '<li class="empty"><i class="fas fa-user-slash"></i><h3>Ninguém por aqui</h3><p>Nenhum membro online com esse filtro.</p></li>';
  }

  function renderVoice() {
    var channels = (data && Array.isArray(data.voice) ? data.voice : []).slice();
    if (!data.widget || !channels.length) { voiceBox.hidden = true; return; }
    var byChannel = {};
    members().forEach(function (m) { if (m.voice) (byChannel[m.voice] = byChannel[m.voice] || []).push(m); });
    channels.sort(function (a, b) { return b.members - a.members; });
    voiceEl.innerHTML = channels.map(function (c) {
      var who = byChannel[c.name] || [];
      return '<li class="dc-channel' + (c.members ? ' is-active' : '') + '">' +
        '<div class="dc-channel-row"><span>' + esc(c.name) + '</span><b>' + c.members + '</b></div>' +
        (who.length ? '<div class="dc-faces">' + who.slice(0, 8).map(function (m) {
          return MJB.safeUrl(m.avatar) !== '#'
            ? '<img src="' + esc(m.avatar) + '" alt="' + esc(m.name) + '" title="' + esc(m.name) + '" width="24" height="24" loading="lazy">'
            : '<span title="' + esc(m.name) + '">' + esc(String(m.name || '?').charAt(0)) + '</span>';
        }).join('') + '</div>' : '') +
      '</li>';
    }).join('');
    voiceBox.hidden = false;
  }

  function renderUpdated() {
    var t = data && data.updated_at ? new Date(data.updated_at * 1000) : null;
    var shown = data && Array.isArray(data.members) ? data.members.length : 0;
    var parts = [];
    if (t && !isNaN(t)) parts.push('Atualizado ' + MJB.timeAgo(t.toISOString()));
    if (data.widget && data.server.online > shown) parts.push('o Discord mostra até ' + shown + ' dos ' + data.server.online + ' online');
    updatedEl.textContent = parts.join(' · ');
  }

  function render() {
    serverEl.innerHTML = MJB.dc.serverCard(data);
    renderChips();
    renderList();
    renderVoice();
    renderUpdated();
    page.removeAttribute('aria-busy');
  }

  function fail() {
    page.removeAttribute('aria-busy');
    page.innerHTML = '<div class="empty"><i class="fab fa-discord"></i><h3>Discord indisponível</h3>' +
      '<p>Não conseguimos carregar o servidor agora. Você ainda pode entrar direto pelo convite.</p>' +
      '<a class="btn btn-primary" href="' + esc(MJB.dc.invite(null)) + '" target="_blank" rel="noopener"><i class="fab fa-discord"></i> Entrar no servidor</a></div>';
  }

  /** Busca direto (sem o cache em memória do MJB) para a atualização periódica. */
  function load(first) {
    return fetch(MJB.CDN + '/discord', { cache: first ? 'default' : 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.server) throw new Error('sem servidor');
        data = d;
        render();
      })
      .catch(function () { if (first) fail(); });
  }

  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    filter = b.getAttribute('data-filter');
    renderChips();
    renderList();
  });
  searchEl.addEventListener('input', function () { query = searchEl.value; if (data) renderList(); });

  listEl.innerHTML = new Array(9).join('<li class="dc-member is-skeleton"><span class="dc-avatar skeleton"></span><span class="dc-who"><span class="skeleton line"></span></span></li>');
  load(true);
  setInterval(function () { if (!document.hidden) load(false); }, REFRESH);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && data) load(false); });
})();
