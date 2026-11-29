/* Loja oficial: lista de produtos com filtro por categoria.
   Para adicionar um produto, basta incluir um item em PRODUCTS. */
(function () {
  'use strict';

  var PRODUCTS = [
    { title: 'Placa-mãe Gigabyte B550M', category: 'Hardware', badge: 'Top Tier', image: 'Store/b550ma.webp', link: 'https://mercadolivre.com/sec/1bos8SN',
      description: 'AMD B550 ultra durável com VRM Pure Digital, slot PCIe 4.0 x16 e suporte a Ryzen 5000.' },
    { title: 'Placa-mãe Gigabyte B840M Aorus Elite', category: 'Hardware', badge: 'Top Tier', image: 'Store/b840.webp', link: 'https://mercadolivre.com/sec/1gvyymY',
      description: 'B840M AORUS ELITE WIFI6E para processadores AM5, com desempenho incomparável.' },
    { title: 'Placa-mãe ASRock B650 PG Lightning', category: 'Hardware', badge: 'Top Tier', image: 'Store/b650.webp', link: 'https://mercadolivre.com/sec/2mVw9SN',
      description: 'Placa-mãe focada em desempenho, projetada para a plataforma AMD AM5, com Wi-Fi.' },
    { title: 'Water Cooler Deepcool LE360 V2', category: 'Hardware', badge: 'High End', image: 'Store/ld360.webp', link: 'https://mercadolivre.com/sec/1W4LnQJ',
      description: 'Tecnologia anti-leak patenteada que regula a pressão interna e aumenta a durabilidade.' },
    { title: 'Water Cooler Digoo Aurora', category: 'Hardware', badge: 'Best Value', image: 'Store/wca360.webp', link: 'https://mercadolivre.com/sec/1uP8uNj',
      description: 'Resfriamento extremo com tela LCD e RGB. Desempenho de elite com visual sofisticado.' },
    { title: 'Zotac RTX 5060 OC', category: 'Hardware', badge: 'Best Value', image: 'Store/zotac5060.webp', link: 'https://meli.la/2z2hb2N',
      description: 'Arquitetura NVIDIA Blackwell com recursos de IA nos jogos e aplicações mais recentes.' },
    { title: 'MSI GeForce RTX 5070 Ti', category: 'Hardware', badge: 'High End', image: 'Store/inspirertx5070.webp', link: 'https://meli.la/1azRH9s',
      description: 'RTX 5070 Ti 16G INSPIRE 3X OC PLUS — desempenho de elite em formato compacto.' },
    { title: 'KZ EDX Pro', category: 'Áudio', badge: 'Best Value', image: 'Store/kzedxpro.webp', link: 'https://meli.la/2rcsNKY',
      description: 'Dois drivers dinâmicos de 10 mm por lado e placa de metal embutida na lateral.' },
    { title: 'HyperX QuadCast 2', category: 'Áudio', badge: 'Best Value', image: 'Store/quadcast2.webp', link: 'https://meli.la/1hBxFUq',
      description: 'Gravação em alta resolução com qualidade de estúdio, captando cada detalhe da sua voz.' },
    { title: 'Logitech G Pro X Superlight 2', category: 'Periféricos', badge: 'Best Value', image: 'Store/superlight2.webp', link: 'https://meli.la/2uSqKG4',
      description: 'A evolução de um ícone: agora mais rápido e mais preciso.' }
  ];

  var BADGE = { 'Top Tier': 'badge-red', 'High End': 'badge-gold', 'Best Value': 'badge-outline' };
  var grid = document.getElementById('products');
  var chips = document.getElementById('shop-chips');

  function render(filter) {
    var list = PRODUCTS.filter(function (p) { return filter === 'all' || p.category === filter; });
    grid.innerHTML = list.map(function (p) {
      return '<article class="product reveal">' +
        '<div class="media">' +
          '<img src="/assets/img/' + p.image + '" alt="' + MJB.esc(p.title) + '" loading="lazy" decoding="async">' +
          '<span class="tl badge ' + (BADGE[p.badge] || 'badge-outline') + '">' + MJB.esc(p.badge) + '</span>' +
          '<span class="tr badge badge-outline">' + MJB.esc(p.category) + '</span>' +
        '</div>' +
        '<div class="body">' +
          '<h3>' + MJB.esc(p.title) + '</h3>' +
          '<p>' + MJB.esc(p.description) + '</p>' +
          '<a class="btn btn-primary btn-block" href="' + MJB.esc(p.link) + '" target="_blank" rel="noopener sponsored">Comprar agora <i class="fas fa-cart-shopping"></i></a>' +
        '</div>' +
      '</article>';
    }).join('');
    MJB.reveal(grid);
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('is-active', c === b); });
    render(b.getAttribute('data-filter'));
  });

  render('all');
})();
