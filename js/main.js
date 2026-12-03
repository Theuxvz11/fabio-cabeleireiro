/* ==========================================================================
   Navegação, cabeçalho e detalhes gerais da interface
   ========================================================================== */

(function () {
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');

  /* Cabeçalho ganha fundo sólido ao rolar */
  if (header) {
    const aoRolar = function () {
      header.dataset.scrolled = window.scrollY > 8 ? 'true' : 'false';
    };
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
  }

  /* Menu mobile */
  if (toggle && nav) {
    const fechar = function () {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    const abrir = function () {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    };

    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') {
        fechar();
      } else {
        abrir();
      }
    });

    nav.addEventListener('click', function (evento) {
      if (evento.target.closest('a')) fechar();
    });

    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        fechar();
        toggle.focus();
      }
    });

    document.addEventListener('click', function (evento) {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(evento.target) || toggle.contains(evento.target)) return;
      fechar();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) fechar();
    });
  }

  /* Item de navegação ativo conforme a página aberta */
  const pagina = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('[data-nav] a[href]').forEach(function (link) {
    const destino = link.getAttribute('href').split('?')[0].split('#')[0];
    if (destino === pagina) {
      link.setAttribute('aria-current', 'page');
    }
  });

  /* Ano do rodapé e número exibido */
  const F = window.FABIO;
  if (F) {
    document.querySelectorAll('[data-ano]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });

    document.querySelectorAll('[data-whatsapp-exibicao]').forEach(function (el) {
      el.textContent = F.whatsapp.exibicao;
    });

    document.querySelectorAll('[data-instagram]').forEach(function (el) {
      el.textContent = F.contato.instagram;
    });

    document.querySelectorAll('[data-endereco]').forEach(function (el) {
      el.textContent = F.contato.endereco;
    });

    document.querySelectorAll('[data-cidade]').forEach(function (el) {
      el.textContent = F.contato.cidade;
    });

    const linkWhats = document.querySelectorAll('[data-whatsapp-link]');
    linkWhats.forEach(function (el) {
      el.setAttribute(
        'href',
        'https://wa.me/' + F.whatsapp.numero + '?text=' +
          encodeURIComponent('Olá! Gostaria de saber mais sobre os serviços do Fábio Cabeleireiro.')
      );
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });

    const linkInsta = document.querySelectorAll('[data-instagram-link]');
    linkInsta.forEach(function (el) {
      el.setAttribute('href', F.contato.instagramUrl);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });
  }
})();
