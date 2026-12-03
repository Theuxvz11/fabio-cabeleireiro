/* ==========================================================================
   Renderização dos serviços (usada na home e na página de serviços)
   ========================================================================== */

(function () {
  const F = window.FABIO;
  const U = F.utils;

  const ICONE_RELOGIO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  function criarCard(servico) {
    const card = document.createElement('article');
    card.className = 'service-card';
    card.dataset.categoria = servico.categoria;

    card.innerHTML =
      '<div class="service-card__media">' +
        '<img src="' + servico.imagem + '" alt="' + servico.nome + ' — imagem ilustrativa" ' +
          'loading="lazy" width="800" height="600">' +
        '<span class="service-card__price">' + U.preco(servico.preco) + '</span>' +
      '</div>' +
      '<div class="service-card__body">' +
        '<p class="service-card__tag">' + servico.categoria + '</p>' +
        '<h3 class="service-card__title">' + servico.nome + '</h3>' +
        '<p class="service-card__desc">' + servico.descricao + '</p>' +
        '<dl class="service-card__meta">' +
          '<div><dt>' + ICONE_RELOGIO + 'Duração</dt><dd>' + U.duracao(servico.duracao) + '</dd></div>' +
        '</dl>' +
        '<div class="service-card__actions">' +
          '<a class="btn btn--ghost btn--sm" href="agendamento.html?servico=' + servico.id + '">Agendar</a>' +
        '</div>' +
      '</div>';

    return card;
  }

  /* Home: apenas os destaques */
  const casa = document.querySelector('[data-servicos="home"]');
  if (casa) {
    F.servicos
      .filter(function (servico) {
        return servico.destaque;
      })
      .slice(0, 4)
      .forEach(function (servico) {
        casa.appendChild(criarCard(servico));
      });
  }

  /* Página de serviços: todos, com filtro */
  const lista = document.querySelector('[data-servicos="todos"]');
  if (lista) {
    F.servicos.forEach(function (servico) {
      lista.appendChild(criarCard(servico));
    });

    const chips = Array.from(document.querySelectorAll('[data-filtro]'));
    const contador = document.querySelector('[data-contador]');
    const vazio = document.querySelector('[data-vazio]');

    function aplicar(filtro) {
      let visiveis = 0;

      Array.from(lista.children).forEach(function (card) {
        const mostrar = filtro === 'todos' || card.dataset.categoria === filtro;
        card.hidden = !mostrar;
        if (mostrar) visiveis += 1;
      });

      if (contador) {
        contador.textContent = visiveis === 1 ? '1 serviço' : visiveis + ' serviços';
      }

      if (vazio) {
        vazio.hidden = visiveis !== 0;
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (outro) {
          outro.setAttribute('aria-pressed', 'false');
        });
        chip.setAttribute('aria-pressed', 'true');
        aplicar(chip.dataset.filtro);
      });
    });

    aplicar('todos');
  }
})();
