/* =========================================================
   Discord: cartão do servidor e lista de quem está online.
   Usado pela seção da home (resumida) e pela página /discord/ (completa).
   Expõe MJB.dc com: STATUS, serverCard, memberItem, invite.
   ========================================================= */
(function () {
  'use strict';

  var esc = MJB.esc;
  var FALLBACK_INVITE = 'https://discord.gg/guy7HVmNp8';
  var STATUS = { online: 'Online', idle: 'Ausente', dnd: 'Não perturbe' };

  function hasUrl(u) { return MJB.safeUrl(u) !== '#'; }
  function initial(name) { return esc(String(name || '?').trim().charAt(0).toUpperCase() || '?'); }
  function invite(d) { return d && hasUrl(d.server.invite) ? d.server.invite : FALLBACK_INVITE; }
  function status(m) { return STATUS[m.status] ? m.status : 'online'; }

  /** Cartão da esquerda: banner, ícone, nome, totais e botão de entrar. */
  function serverCard(d) {
    var s = d.server;
    var icon = hasUrl(s.icon)
      ? '<img class="dc-icon" src="' + esc(s.icon) + '" alt="" width="72" height="72" loading="lazy">'
      : '<span class="dc-icon dc-icon--empty">' + initial(s.name) + '</span>';
    return '' +
      '<div class="dc-server"' + (hasUrl(s.banner) ? ' style="--dc-banner:url(&quot;' + esc(s.banner) + '&quot;)"' : '') + '>' +
        '<div class="dc-head">' + icon + '<div><h3>' + esc(s.name) + '</h3>' +
          (s.description ? '<p>' + esc(s.description) + '</p>' : '') + '</div></div>' +
        '<div class="dc-counts">' +
          '<span><i class="dc-dot dc-dot--online"></i><b data-dc-online>' + MJB.compact(s.online) + '</b> online</span>' +
          '<span><i class="dc-dot dc-dot--members"></i><b data-dc-members>' + MJB.compact(s.members) + '</b> membros</span>' +
        '</div>' +
        '<a class="btn btn-primary btn-block dc-join" href="' + esc(invite(d)) + '" target="_blank" rel="noopener"><i class="fab fa-discord"></i> Entrar no servidor</a>' +
      '</div>';
  }

  /** Uma pessoa online: avatar com bolinha de status, nome e o que está fazendo. */
  function memberItem(m) {
    var st = status(m);
    var avatar = hasUrl(m.avatar)
      ? '<img src="' + esc(m.avatar) + '" alt="" width="36" height="36" loading="lazy">'
      : '<span>' + initial(m.name) + '</span>';
    var sub = m.voice ? '<i class="fas fa-volume-high"></i> ' + esc(m.voice)
      : m.activity ? '<i class="fas fa-gamepad"></i> ' + esc(m.activity)
      : STATUS[st];
    return '<li class="dc-member">' +
      '<span class="dc-avatar">' + avatar + '<i class="dc-dot dc-dot--' + st + '" title="' + STATUS[st] + '"></i></span>' +
      '<span class="dc-who"><b>' + esc(m.name) + '</b><small>' + sub + '</small></span></li>';
  }

  MJB.dc = { STATUS: STATUS, serverCard: serverCard, memberItem: memberItem, invite: invite, status: status };
})();
