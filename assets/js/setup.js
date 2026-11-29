/* Setup: troca entre PC de guerra e PC de transmissão */
(function () {
  'use strict';
  var tabs = document.querySelectorAll('.tab[data-tab]');
  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name = btn.getAttribute('data-tab');
      tabs.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
        document.getElementById('tab-' + b.getAttribute('data-tab')).hidden = !on;
      });
      MJB.reveal(document.getElementById('tab-' + name));
    });
  });
})();
