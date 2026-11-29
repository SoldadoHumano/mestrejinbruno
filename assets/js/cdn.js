/* =========================================================
   Cliente do CDN (cdn.byvitor.com.br/mestrejinbruno)
   Expõe window.MJB com: track, youtube, twitch e utilitários.
   ========================================================= */
(function () {
  'use strict';

  var CDN = 'https://cdn.byvitor.com.br/mestrejinbruno';
  var cache = {};

  /**
   * Envia um evento de métrica (view ou click). Nunca lança erro.
   * Usa fetch com keepalive e não sendBeacon: bloqueadores de anúncio barram beacons
   * para outro domínio (net::ERR_BLOCKED_BY_CLIENT). text/plain = sem preflight de CORS.
   */
  function track(event) {
    try {
      var payload = { p: location.pathname + location.search, r: document.referrer };
      for (var k in event) payload[k] = event[k];
      var body = JSON.stringify(payload);
      var opts = { method: 'POST', body: body, keepalive: true, mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain' } };
      fetch(CDN + '/a', opts).then(function (r) {
        // CDN ainda sem a rota nova: usa a antiga.
        if (r.status === 404 || r.status === 405) return fetch(CDN + '/e', opts);
      }).catch(function () {});
    } catch (e) { /* métricas nunca quebram o site */ }
  }

  /** GET com timeout e cache em memória por URL. */
  function getJSON(path) {
    if (cache[path]) return cache[path];
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 8000);
    cache[path] = fetch(CDN + path, { signal: ctrl && ctrl.signal })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .finally(function () { if (timer) clearTimeout(timer); })
      .catch(function (err) { delete cache[path]; throw err; });
    return cache[path];
  }

  /** Vídeos do YouTube (mais recentes primeiro). */
  function youtube(opts) {
    opts = opts || {};
    var q = '?limit=' + (opts.limit || 12);
    if (opts.channel) q += '&channel=' + encodeURIComponent(opts.channel);
    return getJSON('/youtube' + q).then(function (list) { return Array.isArray(list) ? list : []; });
  }

  /** Status ao vivo + lives passadas da Twitch. */
  function twitch(opts) {
    opts = opts || {};
    return getJSON('/twitch?limit=' + (opts.limit || 12)).then(function (d) {
      return { live: (d && d.live) || null, vods: (d && Array.isArray(d.vods)) ? d.vods : [] };
    });
  }

  /** Servidor do Discord: totais e quem está online (null se não configurado). */
  function discord() {
    return getJSON('/discord').then(function (d) { return d && d.server ? d : null; });
  }

  /* ---------------- utilitários ---------------- */

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** Só deixa passar URLs http(s) ou caminhos do próprio site — evita javascript: vindos da API. */
  function safeUrl(url) {
    return /^(https?:\/\/|\/(?!\/))/i.test(String(url || '')) ? String(url) : '#';
  }

  var nf = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
  function compact(n) { return nf.format(Number(n) || 0); }

  function duration(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  }

  var rtf = 'RelativeTimeFormat' in Intl ? new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' }) : null;
  function timeAgo(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var diff = (d.getTime() - Date.now()) / 1000;
    var units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (var i = 0; i < units.length; i++) {
      if (Math.abs(diff) >= units[i][1] || units[i][0] === 'minute') {
        var v = Math.round(diff / units[i][1]);
        return rtf ? rtf.format(v, units[i][0]) : d.toLocaleDateString('pt-BR');
      }
    }
    return '';
  }

  function fullDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  /** Thumbnail da Twitch pode vir com placeholders %{width}x%{height}. */
  function twitchThumb(url) {
    return String(url || '').replace('%{width}', '640').replace('%{height}', '360').replace('{width}', '640').replace('{height}', '360');
  }

  // Vídeos antigos (usados só se o CDN estiver fora do ar ou sem chave configurada)
  var LEGACY_VIDEOS = [
    ['O RIVAL MAIS VERGONHOSO DA RANQUEADA NO eFootball 26 !', '2026-05-20', 26],
    ['O PROBLEMA REAL DA CAMPANHA NARUTO NO eFOOTBALL 2026', '2026-05-06', 25],
    ['O MOTIVO REAL DA MINHA PAUSA NO EFOOTBALL 2026', '2026-04-27', 24],
    ['O novo Gabriel Bastituta É Insano e o melhor de graça na Steam — eFootball 2026', '2026-02-16', 22],
    ['Acelera Para a Vitória: Sorteio Mad Max — Steam eFootball', '2026-02-08', 21],
    ['SuperFrame VisionX: o monitor mais rápido que já usei? 480Hz / 4K 240Hz', '2026-01-25', 4],
    ['A MELHOR FICHA DO XABI ALONSO — eFootball 2026', '2026-01-11', 20],
    ['RANQUEADA NÃO PERDOA… VINI 102 É SACANAGEM | eFootball 2026', '2026-01-05', 19],
    ['COMO BUGA A JOGABILIDADE DO DEAN HUIJSEN — eFootball 2026', '2026-01-02', 18],
    ['NÃO ERRE NA ESCOLHA DO SEU PRESENTE! eFootball 2026', '2025-12-31', 17],
    ['PEGUE TODOS DE GRAÇA — FESTIVAL SEASON eFootball 2026', '2025-12-29', 16],
    ['SORTEIO EXCLUSIVO: Ganhe Ad Infinitum na Steam!', '2025-04-19', 11],
    ['Review sincero do Logitech G304 + sorteio especial', '2024-05-05', 1],
    ['Unboxing completo da Mesa Controladora Rise Mode Vision 01', '2024-07-03', 5],
    ['Comprei a RTX 4070… Fiz besteira?', '2024-03-15', 2],
    ['Testamos o Monitor TGT Gamer ST17G (17″ 75 Hz) — Vale a pena?', '2024-01-14', 3],
    ['Quem está vendo sua live na Twitch? Descubra agora!', '2023-08-31', 6],
    ['A NOVA JORNADA!', '2023-04-05', 13],
    ['Como agir quando a Twitch ignora seu ticket', '2022-12-28', 12],
    ['Minha conta da Twitch foi hackeada… será o fim?', '2022-12-25', 14],
    ['Problema grave no Redragon M711? Veja antes de comprar!', '2022-09-23', 7],
    ['SORTEIO DO CANAL — F1 2020 Deluxe Schumacher Edition (PS4)', '2021-08-27', 10],
    ['SORTEIO: The Last of Us Parte 2 (PS4)', '2021-01-23', 15],
    ['Como mudar o tema do PS4/PS5 pelo celular', '2019-09-21', 9],
    ['Como trocar a capa da live no PS4/PS5 pelo celular', '2019-04-30', 8]
  ].map(function (r) {
    return { id: 'legacy-' + r[2], title: r[0], published_at: r[1] + 'T12:00:00-03:00', thumbnail: '/assets/img/news/video' + r[2] + '.webp', _href: 'https://youtube.com/@MestreJinBruno' };
  });

  var FALLBACK_THUMB = '/assets/img/fallback-thumb.svg';

  /** HTML de um card de vídeo (YouTube) ou VOD (Twitch). */
  function videoCard(item, source) {
    var isYT = source === 'youtube';
    var legacy = !!item._href;
    var href = legacy ? item._href : isYT ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(item.id) : safeUrl(item.url);
    var thumb = isYT ? item.thumbnail : twitchThumb(item.thumbnail);
    var date = isYT ? item.published_at : item.created_at;
    var tags = (item._tags || []).map(function (t) { return '<span class="badge badge-red">' + esc(t) + '</span>'; }).join('');
    var platform = isYT
      ? '<span class="badge badge-youtube"><i class="fab fa-youtube"></i> YouTube</span>'
      : '<span class="badge badge-twitch"><i class="fab fa-twitch"></i> VOD</span>';

    var meta = '<span title="' + esc(fullDate(date)) + '"><i class="far fa-clock"></i>' + esc(timeAgo(date)) + '</span>' +
      (legacy ? '' : '<span><i class="far fa-eye"></i>' + compact(item.views) + '</span>');
    if (isYT && item.likes != null) meta += '<span><i class="far fa-thumbs-up"></i>' + compact(item.likes) + '</span>';

    return '' +
      '<a class="video-card reveal" href="' + esc(href) + '" target="_blank" rel="noopener"' + (legacy ? '' : ' data-track-source="' + source + '" data-track-id="' + esc(item.id) + '"') + '>' +
        '<div class="thumb">' +
          '<img src="' + esc(safeUrl(thumb) === '#' ? FALLBACK_THUMB : thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + FALLBACK_THUMB + '\'">' +
          '<div class="tl">' + platform + tags + '</div>' +
          (item.duration ? '<div class="br"><span class="duration">' + duration(item.duration) + '</span></div>' : '') +
          '<span class="play"><i class="fas fa-play"></i></span>' +
        '</div>' +
        '<div class="body">' +
          (isYT && item.channel_title ? '<span class="channel">' + esc(item.channel_title) + '</span>' : '') +
          '<h3 class="title">' + esc(item.title) + '</h3>' +
          '<div class="meta">' + meta + '</div>' +
        '</div>' +
      '</a>';
  }

  function skeletons(n) {
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<div class="video-card is-skeleton" aria-hidden="true"><div class="thumb skeleton"></div>' +
        '<div class="body"><div class="skeleton line"></div><div class="skeleton line short"></div></div></div>';
    }
    return html;
  }

  // Registra cliques em qualquer card com data-track-source (delegação global).
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-track-source]');
    if (el) track({ t: 'click', s: el.getAttribute('data-track-source'), v: el.getAttribute('data-track-id') });
  });

  window.MJB = {
    CDN: CDN, track: track, youtube: youtube, twitch: twitch, discord: discord,
    esc: esc, safeUrl: safeUrl, compact: compact, duration: duration, timeAgo: timeAgo, fullDate: fullDate,
    twitchThumb: twitchThumb, LEGACY_VIDEOS: LEGACY_VIDEOS, videoCard: videoCard, skeletons: skeletons, FALLBACK_THUMB: FALLBACK_THUMB
  };
})();
