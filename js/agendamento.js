/* ==========================================================================
   AGENDAMENTO — assistente em 5 etapas
   Serviço → Data → Horário → Nome → Confirmação (WhatsApp)
   ========================================================================== */

(function () {
  const F = window.FABIO;
  const U = F.utils;

  const rota = document.querySelector('[data-form]');
  if (!rota) return;

  const paineis = Array.from(document.querySelectorAll('[data-panel]'));
  const passos = Array.from(document.querySelectorAll('[data-passo]'));
  const btnVoltar = document.querySelector('[data-voltar]');
  const btnContinuar = document.querySelector('[data-continuar]');
  const linkWhats = document.querySelector('[data-wa]');
  const alerta = document.querySelector('[data-alerta]');
  const aoVivo = document.querySelector('[data-live]');
  const indicadorEtapa = document.querySelector('[data-mobile-etapa]');
  const indicadorRotulo = document.querySelector('[data-mobile-rotulo]');

  const listaServicos = document.querySelector('[data-servicos-opcoes]');
  const campoData = document.querySelector('[data-data]');
  const diasRapidos = document.querySelector('[data-dias]');
  const mesAtual = document.querySelector('[data-mes-atual]');
  const contadorPagina = document.querySelector('[data-pagina-atual]');
  const pontosDias = document.querySelector('[data-pontos]');
  const setaAnterior = document.querySelector('[data-carrossel-anterior]');
  const setaProximo = document.querySelector('[data-carrossel-proximo]');
  const listaHorarios = document.querySelector('[data-horarios]');
  const rotuloDia = document.querySelector('[data-horarios-dia]');
  const campoNome = document.querySelector('[data-nome]');
  const campoObs = document.querySelector('[data-obs]');
  const resumo = document.querySelector('[data-resumo]');

  const estado = {
    servico: null,
    data: null,
    hora: null,
    nome: '',
    observacoes: '',
  };

  let etapa = 1;
  let salvo = false;

  const DIAS_POR_BLOCO = 30;
  let blocosDeDias = [];
  let paginaAtual = 0;
  let quadroDeRolagem = null;
  let arrasto = null;
  let ignorarCliqueAte = 0;

  const TOTAL = 5;
  const ROTULOS = ['Serviço', 'Data', 'Horário', 'Nome', 'Confirmar'];

  /* ------------------------------------------------------------------------
     Utilidades locais
     ------------------------------------------------------------------------ */

  function mostrarErro(numero, mensagem) {
    const alvo = document.querySelector('[data-erro="' + numero + '"]');
    if (!alvo) return;
    alvo.textContent = mensagem;
    alvo.classList.add('is-visible');
  }

  function limparErros() {
    document.querySelectorAll('.field__error').forEach(function (el) {
      el.textContent = '';
      el.classList.remove('is-visible');
    });
    if (alerta) alerta.hidden = true;
  }

  function anunciar(texto) {
    if (aoVivo) aoVivo.textContent = texto;
  }

  /* ------------------------------------------------------------------------
     Etapa 1 — serviços
     ------------------------------------------------------------------------ */

  function desenharServicos() {
    if (!listaServicos) return;
    listaServicos.innerHTML = '';

    F.servicos.forEach(function (servico) {
      const opcao = document.createElement('label');
      opcao.className = 'option';

      opcao.innerHTML =
        '<input type="radio" name="servico" value="' + servico.id + '">' +
        '<span class="option__mark" aria-hidden="true"></span>' +
        '<span class="option__body">' +
          '<span class="option__name">' + servico.nome + '</span>' +
          '<span class="option__desc">' + servico.descricao + '</span>' +
        '</span>' +
        '<span class="option__side">' +
          '<span class="option__price">' + U.preco(servico.preco) + '</span>' +
          '<span class="option__time">' + U.duracao(servico.duracao) + '</span>' +
        '</span>';

      const input = opcao.querySelector('input');
      input.checked = estado.servico === servico.id;

      input.addEventListener('change', function () {
        estado.servico = servico.id;
        estado.hora = null;
        limparErros();
      });

      listaServicos.appendChild(opcao);
    });
  }

  /* ------------------------------------------------------------------------
     Etapa 2 — data
     ------------------------------------------------------------------------ */

  let limiteMaximo = null;

  function limitesDeData() {
    const hoje = new Date();
    const ultimo = U.somarDias(hoje, F.agenda.diasAFrente - 1);
    limiteMaximo = U.toISO(ultimo);
  }

  /** dd/mm/aaaa (ou aaaa-mm-dd) → ISO; null quando a data não existe. */
  function brParaIso(texto) {
    const t = String(texto || '').trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;

    const partes = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!partes) return null;

    const dia = Number(partes[1]);
    const mes = Number(partes[2]);
    const ano = Number(partes[3]);
    const data = new Date(ano, mes - 1, dia);

    if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
      return null;
    }

    return U.toISO(data);
  }

  function isoParaBr(iso) {
    return String(iso || '').split('-').reverse().join('/');
  }

  /** Vai preenchendo as barras enquanto a pessoa digita só números. */
  function formatarDataTexto(valor) {
    const digitos = String(valor || '').replace(/\D/g, '').slice(0, 8);
    const partes = [digitos.slice(0, 2)];

    if (digitos.length > 2) partes.push(digitos.slice(2, 4));
    if (digitos.length > 4) partes.push(digitos.slice(4, 8));

    return partes.filter(Boolean).join('/');
  }

  /**
   * Monta as páginas do carrossel em blocos fixos de 30 dias.
   * O rótulo mostra o mês (ou o intervalo de meses) coberto pela página.
   */
  function montarBlocos() {
    const hoje = new Date();
    const paginas = [];

    for (let i = 0; i < F.agenda.diasAFrente; i += DIAS_POR_BLOCO) {
      const dias = [];

      for (let j = i; j < Math.min(i + DIAS_POR_BLOCO, F.agenda.diasAFrente); j += 1) {
        dias.push(U.somarDias(hoje, j));
      }

      if (!dias.length) break;

      const primeiro = U.mesAno(dias[0]);
      const ultimo = U.mesAno(dias[dias.length - 1]);

      paginas.push({
        rotulo: primeiro === ultimo ? primeiro : primeiro + ' – ' + ultimo,
        dias: dias,
      });
    }

    return paginas;
  }

  function criarDia(data) {
    const iso = U.toISO(data);
    const aberto = U.diaAberto(data);
    const hoje = iso === U.hojeISO();

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'quick-day';
    botao.dataset.dia = iso;
    botao.setAttribute('aria-pressed', estado.data === iso ? 'true' : 'false');

    if (hoje) botao.classList.add('quick-day--today');
    if (!aberto) botao.classList.add('quick-day--closed');

    botao.innerHTML =
      '<span class="quick-day__week">' + U.diaSemanaCurto(data) + '</span>' +
      '<span class="quick-day__num">' + String(data.getDate()).padStart(2, '0') + '</span>' +
      '<span class="quick-day__month">' +
        (aberto ? (hoje ? 'hoje' : U.mesCurto(data)) : 'fechado') +
      '</span>';

    if (aberto) {
      botao.addEventListener('click', function () {
        /* Um arrasto no trilho não deve selecionar o dia sem querer */
        if (Date.now() < ignorarCliqueAte) return;
        escolherData(iso);
      });
    } else {
      botao.disabled = true;
      botao.title = 'Fechado neste dia';
    }

    return botao;
  }

  function montarPontos() {
    if (!pontosDias) return;
    pontosDias.innerHTML = '';

    blocosDeDias.forEach(function (bloco, indice) {
      const ponto = document.createElement('button');
      ponto.type = 'button';
      ponto.className = 'day-carousel__dot';
      ponto.setAttribute('aria-label', 'Ver ' + bloco.rotulo + ', página ' + (indice + 1));
      ponto.addEventListener('click', function () {
        irParaPagina(indice);
      });
      pontosDias.appendChild(ponto);
    });
  }

  function reduzirMovimento() {
    return !!(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /* Deslize próprio do carrossel (o nativo não tem velocidade ajustável). */
  let animacaoDoCarrossel = null;

  function cancelarDeslize() {
    if (animacaoDoCarrossel) {
      window.cancelAnimationFrame(animacaoDoCarrossel);
      animacaoDoCarrossel = null;
    }
    if (diasRapidos) diasRapidos.classList.remove('is-deslizando');
  }

  function deslizarAte(alvo) {
    if (!diasRapidos || alvo == null) return;

    cancelarDeslize();

    const inicio = diasRapidos.scrollLeft;
    const distancia = alvo - inicio;

    if (Math.abs(distancia) < 1) return;

    if (reduzirMovimento()) {
      diasRapidos.scrollLeft = alvo;
      return;
    }

    /* sem o snap durante a animação, senão cada quadro pula para a página mais próxima */
    diasRapidos.classList.add('is-deslizando');

    const duracao = 600;
    const t0 = performance.now();
    const suavizar = function (t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    function passo(agora) {
      const t = Math.min(1, (agora - t0) / duracao);
      diasRapidos.scrollLeft = inicio + distancia * suavizar(t);

      if (t < 1) {
        animacaoDoCarrossel = window.requestAnimationFrame(passo);
      } else {
        animacaoDoCarrossel = null;
        diasRapidos.scrollLeft = alvo;
        diasRapidos.classList.remove('is-deslizando');
      }
    }

    animacaoDoCarrossel = window.requestAnimationFrame(passo);
  }

  /* Rótulo do mês: o atual vem para a frente e apaga; o novo aparece de trás. */
  let trocaDeRotulo = 0;

  function trocarRotulo(elemento, texto) {
    if (!elemento || elemento.dataset.rotulo === texto) return;

    if (!elemento.dataset.rotulo || reduzirMovimento()) {
      elemento.dataset.rotulo = texto;
      elemento.textContent = texto;
      return;
    }

    const marca = ++trocaDeRotulo;

    const saida = elemento.animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.05)' },
      ],
      { duration: 120, easing: 'ease-in' }
    );

    saida.onfinish = function () {
      if (marca !== trocaDeRotulo) return;

      elemento.dataset.rotulo = texto;
      elemento.textContent = texto;
      elemento.animate(
        [
          { opacity: 0, transform: 'scale(0.94)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 220, easing: 'ease-out' }
      );
    };
  }

  function atualizarPagina(indice) {
    if (!blocosDeDias.length) return;

    paginaAtual = Math.max(0, Math.min(indice, blocosDeDias.length - 1));

    if (mesAtual) trocarRotulo(mesAtual, blocosDeDias[paginaAtual].rotulo);

    if (contadorPagina) {
      contadorPagina.textContent = paginaAtual + 1 + ' de ' + blocosDeDias.length;
    }

    if (pontosDias) {
      Array.from(pontosDias.children).forEach(function (ponto, i) {
        ponto.setAttribute('aria-current', i === paginaAtual ? 'true' : 'false');
      });
    }

    if (setaAnterior) setaAnterior.disabled = paginaAtual === 0;
    if (setaProximo) setaProximo.disabled = paginaAtual === blocosDeDias.length - 1;
  }

  function irParaPagina(indice, suave) {
    if (!diasRapidos) return;

    const alvo = Math.max(0, Math.min(indice, blocosDeDias.length - 1));

    cancelarDeslize();
    diasRapidos.scrollTo({
      left: alvo * diasRapidos.clientWidth,
      behavior: suave === false ? 'auto' : 'smooth',
    });

    atualizarPagina(alvo);
  }

  function irParaData(iso, deslizar) {
    const indice = blocosDeDias.findIndex(function (bloco) {
      return bloco.dias.some(function (data) {
        return U.toISO(data) === iso;
      });
    });

    if (indice < 0) return;

    if (deslizar && diasRapidos) {
      deslizarAte(indice * diasRapidos.clientWidth);
    } else {
      irParaPagina(indice, false);
    }
  }

  function desenharDias() {
    if (!diasRapidos) return;
    diasRapidos.innerHTML = '';
    blocosDeDias = montarBlocos();

    blocosDeDias.forEach(function (bloco, indice) {
      const secao = document.createElement('section');
      secao.className = 'day-block';
      secao.dataset.pagina = String(indice);
      secao.setAttribute('aria-label', bloco.rotulo);

      const grade = document.createElement('div');
      grade.className = 'day-block__grid';

      bloco.dias.forEach(function (data) {
        grade.appendChild(criarDia(data));
      });

      secao.appendChild(grade);
      diasRapidos.appendChild(secao);
    });

    montarPontos();
    atualizarPagina(0);
  }

  function marcarDia(iso) {
    document.querySelectorAll('.quick-day').forEach(function (botao) {
      botao.setAttribute('aria-pressed', botao.dataset.dia === iso ? 'true' : 'false');
    });
  }

  function escolherData(iso) {
    const data = U.parseISO(iso);
    estado.data = iso;
    estado.hora = null;

    if (campoData) campoData.value = isoParaBr(iso);
    marcarDia(iso);

    const recusar = function (mensagem) {
      estado.data = null;
      marcarDia(null);
      mostrarErro(2, mensagem);
    };

    if (!U.diaAberto(data)) {
      recusar('Não há atendimento nesse dia. Escolha outra data.');
      return;
    }

    if (iso < U.hojeISO()) {
      recusar('Essa data já passou. Escolha uma data futura.');
      return;
    }

    if (limiteMaximo && iso > limiteMaximo) {
      recusar('Escolha uma data dentro dos próximos ' + F.agenda.diasAFrente + ' dias.');
      return;
    }

    irParaData(iso, true);
    limparErros();
    desenharHorarios();
  }

  /* ------------------------------------------------------------------------
     Etapa 3 — horários
     ------------------------------------------------------------------------ */

  /**
   * Primeiro dia a partir de amanhã que ainda tenha horário livre para a
   * duração do serviço escolhido. Serve para o atalho do estado vazio.
   */
  function proximoDiaComHorario() {
    const servico = U.servicoPorId(estado.servico);
    const duracao = servico ? servico.duracao : 30;

    for (let i = 1; i <= F.agenda.diasAFrente; i += 1) {
      const data = U.somarDias(new Date(), i);
      if (!U.diaAberto(data)) continue;

      const iso = U.toISO(data);
      const temVaga = U.horariosDoDia(iso, duracao).some(function (hora) {
        return !U.estaOcupado(iso, hora);
      });

      if (temVaga) return iso;
    }

    return null;
  }

  function irParaProximoDia() {
    const iso = proximoDiaComHorario();

    if (!iso) {
      mostrarErro(3, 'Não encontrei outro dia livre na agenda. Fale com o Fábio pelo WhatsApp.');
      return;
    }

    escolherData(iso);
    anunciar('Próximo dia disponível: ' + U.dataLonga(iso) + '. Escolha o horário.');
  }

  function desenharHorarios() {
    if (!listaHorarios) return;
    listaHorarios.innerHTML = '';

    if (!estado.data || !estado.servico) {
      listaHorarios.innerHTML =
        '<p class="panel__hint">Escolha a data para ver os horários disponíveis.</p>';
      return;
    }

    const servico = U.servicoPorId(estado.servico);
    const horarios = U.horariosDoDia(estado.data, servico ? servico.duracao : 30);

    if (rotuloDia) {
      rotuloDia.innerHTML =
        '<span><strong>' + U.dataCurta(estado.data) + '</strong> · ' + U.dataLonga(estado.data) + '</span>' +
        '<span>' + U.duracao(servico ? servico.duracao : 30) + ' de atendimento</span>';
    }

    if (!horarios.length) {
      const ehHoje = estado.data === U.hojeISO();

      listaHorarios.innerHTML =
        '<div class="empty-state">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' +
          '</svg>' +
          '<strong>' +
            (ehHoje ? 'Não há mais horários hoje' : 'Sem horários neste dia') +
          '</strong>' +
          '<p>' +
            (ehHoje
              ? 'O expediente de hoje já terminou ou não há tempo hábil para este serviço. Veja o próximo dia com vaga — ou fale com o Fábio pelo WhatsApp.'
              : 'Nenhum horário deste dia comporta a duração do serviço escolhido. Escolha outra data — ou fale com o Fábio pelo WhatsApp para combinar um horário.') +
          '</p>' +
          '<button type="button" class="btn btn--gold empty-state__action" data-proximo-dia>' +
            'Ver próximo dia' +
          '</button>' +
        '</div>';

      const atalho = listaHorarios.querySelector('[data-proximo-dia]');
      if (atalho) atalho.addEventListener('click', irParaProximoDia);
      return;
    }

    horarios.forEach(function (hora) {
      const ocupado = U.estaOcupado(estado.data, hora);
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'slot';
      botao.dataset.hora = hora;
      botao.setAttribute('aria-pressed', estado.hora === hora ? 'true' : 'false');

      if (ocupado) {
        botao.disabled = true;
        botao.title = 'Horário já solicitado neste navegador, aguardando confirmação';
        botao.innerHTML = hora + '<span class="slot__note">aguardando</span>';
      } else {
        botao.textContent = hora;
        botao.addEventListener('click', function () {
          estado.hora = hora;
          limparErros();

          Array.from(listaHorarios.querySelectorAll('.slot')).forEach(function (outro) {
            outro.setAttribute('aria-pressed', outro.dataset.hora === hora ? 'true' : 'false');
          });

          window.setTimeout(function () {
            irPara(4);
          }, 220);
        });
      }

      listaHorarios.appendChild(botao);
    });
  }

  /* ------------------------------------------------------------------------
     Etapa 5 — resumo
     ------------------------------------------------------------------------ */

  function desenharResumo() {
    if (!resumo) return;

    const servico = U.servicoPorId(estado.servico);
    if (!servico) return;

    const linhas = [
      ['1', 'Serviço', servico.nome + ' · ' + U.preco(servico.preco) + ' · ' + U.duracao(servico.duracao)],
      ['2', 'Data', U.dataCurta(estado.data) + ' · ' + U.dataLonga(estado.data)],
      ['3', 'Horário', estado.hora],
      ['4', 'Nome', estado.nome],
    ];

    resumo.innerHTML = linhas
      .map(function (linha) {
        const icones = {
          1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>',
          2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>',
          3: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
          4: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
        };

        return (
          '<div class="summary__row">' +
            '<dt>' + icones[linha[0]] + linha[1] + '</dt>' +
            '<dd>' + linha[2] + '</dd>' +
            '<button type="button" class="summary__edit" data-editar="' + linha[0] + '">editar</button>' +
          '</div>'
        );
      })
      .join('');

    if (estado.observacoes) {
      resumo.innerHTML +=
        '<div class="summary__row">' +
          '<dt><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h10"/></svg>Observações</dt>' +
          '<dd class="summary__obs">' + escapar(estado.observacoes) + '</dd>' +
          '<button type="button" class="summary__edit" data-editar="4">editar</button>' +
        '</div>';
    }

    resumo.querySelectorAll('[data-editar]').forEach(function (botao) {
      botao.addEventListener('click', function () {
        irPara(Number(botao.dataset.editar));
      });
    });

    if (linkWhats) {
      linkWhats.href = F.whatsapp.montarLink({
        nome: estado.nome,
        servico: servico,
        data: estado.data,
        hora: estado.hora,
        observacoes: estado.observacoes,
      });
    }
  }

  function escapar(texto) {
    return String(texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Meus pedidos — o que já foi pedido neste navegador
     ------------------------------------------------------------------------ */

  const meusPedidos = document.querySelector('[data-meus-pedidos]');
  const meusPedidosLista = document.querySelector('[data-meus-pedidos-lista]');
  const meusPedidosContagem = document.querySelector('[data-meus-pedidos-contagem]');
  const meusPedidosAviso = document.querySelector('[data-meus-pedidos-aviso]');
  const meusPedidosResumo = document.querySelector('[data-meus-pedidos-resumo]');

  function desenharMeusPedidos() {
    if (!meusPedidos || !meusPedidosLista) return;

    const hoje = U.hojeISO();

    /* guarda o índice original para o cancelamento e esconde os que já passaram */
    const pedidos = U.agendamentosSalvos()
      .map(function (pedido, indice) {
        return { pedido: pedido, indice: indice };
      })
      .filter(function (item) {
        return item.pedido && item.pedido.data && item.pedido.data >= hoje;
      })
      .sort(function (a, b) {
        const chaveA = a.pedido.data + ' ' + (a.pedido.hora || '');
        const chaveB = b.pedido.data + ' ' + (b.pedido.hora || '');
        return chaveA.localeCompare(chaveB);
      });

    const total = pedidos.length;

    meusPedidos.hidden = total === 0;

    if (meusPedidosAviso) meusPedidosAviso.hidden = total === 0;
    if (meusPedidosResumo) {
      meusPedidosResumo.textContent =
        total === 1
          ? 'Você tem 1 pedido aguardando confirmação.'
          : 'Você tem ' + total + ' pedidos aguardando confirmação.';
    }
    if (meusPedidosContagem) {
      meusPedidosContagem.textContent = total === 1 ? '1 pedido' : total + ' pedidos';
    }

    meusPedidosLista.innerHTML = pedidos
      .map(function (item) {
        const pedido = item.pedido;
        const quando =
          U.dataCurta(pedido.data) +
          (pedido.hora ? ' · ' + pedido.hora : '') +
          ' · ' + U.dataLonga(pedido.data).split(',')[0];

        return (
          '<li class="my-order">' +
            '<div class="my-order__info">' +
              '<strong class="my-order__servico">' + escapar(pedido.servicoNome || 'Serviço') + '</strong>' +
              '<span class="my-order__quando">' + escapar(quando) + '</span>' +
              '<span class="my-order__status">aguardando</span>' +
            '</div>' +
            '<button type="button" class="my-order__cancel" data-cancelar="' + item.indice + '">Cancelar</button>' +
          '</li>'
        );
      })
      .join('');
  }

  if (meusPedidosLista) {
    meusPedidosLista.addEventListener('click', function (evento) {
      const botao = evento.target.closest('[data-cancelar]');
      if (!botao) return;

      const indice = Number(botao.dataset.cancelar);
      const pedido = U.agendamentosSalvos()[indice];
      if (!pedido) return;

      const ok = window.confirm(
        'Cancelar o pedido de ' + U.dataCurta(pedido.data) +
        (pedido.hora ? ' às ' + pedido.hora : '') + '?'
      );
      if (!ok) return;

      U.removerAgendamento(indice);
      desenharMeusPedidos();
      if (etapa === 3) desenharHorarios();
    });
  }

  /* ------------------------------------------------------------------------
     Navegação entre etapas
     ------------------------------------------------------------------------ */

  function atualizarPassos() {
    passos.forEach(function (passo) {
      const numero = Number(passo.dataset.passo);
      let estadoPasso = 'pending';

      if (numero === etapa) estadoPasso = 'current';
      else if (numero < etapa) estadoPasso = 'done';

      passo.dataset.state = estadoPasso;
      passo.disabled = numero >= etapa;
      passo.setAttribute('aria-current', numero === etapa ? 'step' : 'false');
    });

    paineis.forEach(function (painel) {
      painel.hidden = Number(painel.dataset.panel) !== etapa;
    });

    if (btnVoltar) btnVoltar.hidden = etapa === 1;

    if (btnContinuar && linkWhats) {
      btnContinuar.hidden = etapa === TOTAL;
      linkWhats.hidden = etapa !== TOTAL;
    }

    if (indicadorEtapa) indicadorEtapa.textContent = 'Etapa ' + etapa + ' de ' + TOTAL;
    if (indicadorRotulo) indicadorRotulo.textContent = ROTULOS[etapa - 1];
  }

  function irPara(destino) {
    if (destino < 1 || destino > TOTAL) return;
    etapa = destino;
    limparErros();
    atualizarPassos();

    if (etapa === 3) desenharHorarios();
    if (etapa === 5) desenharResumo();

    /* Ao voltar para a data, mostra a quinzena que contém o dia escolhido */
    if (etapa === 2 && estado.data) irParaData(estado.data);

    const titulo = document.querySelector('[data-panel="' + etapa + '"] .panel__title');
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: true });
    }

    anunciar('Etapa ' + etapa + ' de ' + TOTAL + ': ' + ROTULOS[etapa - 1]);

    const topo = document.querySelector('.wizard');
    if (topo && window.scrollY > topo.offsetTop) {
      topo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function validarEtapa() {
    if (etapa === 1) {
      if (!estado.servico) {
        mostrarErro(1, 'Escolha um serviço para continuar.');
        return false;
      }
      return true;
    }

    if (etapa === 2) {
      if (!campoData || !campoData.value.trim()) {
        mostrarErro(2, 'Escolha uma data para continuar.');
        return false;
      }

      const iso = brParaIso(campoData.value);

      if (!iso) {
        mostrarErro(2, 'Data inválida. Digite no formato dd/mm/aaaa.');
        return false;
      }

      const data = U.parseISO(iso);

      if (!U.diaAberto(data)) {
        mostrarErro(2, 'Não há atendimento nesse dia. Escolha outra data.');
        return false;
      }

      if (iso < U.hojeISO()) {
        mostrarErro(2, 'Essa data já passou. Escolha uma data futura.');
        return false;
      }

      if (limiteMaximo && iso > limiteMaximo) {
        mostrarErro(2, 'Escolha uma data dentro dos próximos ' + F.agenda.diasAFrente + ' dias.');
        return false;
      }

      campoData.value = isoParaBr(iso);
      marcarDia(iso);
      estado.data = iso;
      return true;
    }

    if (etapa === 3) {
      if (!estado.hora) {
        const servico = U.servicoPorId(estado.servico);
        const livres = estado.data
          ? U.horariosDoDia(estado.data, servico ? servico.duracao : 30)
          : [];

        if (!livres.length) {
          mostrarErro(
            3,
            estado.data === U.hojeISO()
              ? 'Não há mais horários hoje. Toque em “Ver próximo dia”.'
              : 'Não há horários neste dia. Escolha outra data.'
          );
        } else {
          mostrarErro(3, 'Escolha um horário para continuar.');
        }

        return false;
      }
      return true;
    }

    if (etapa === 4) {
      const nome = campoNome ? campoNome.value.trim() : '';
      if (nome.length < 3) {
        mostrarErro(4, 'Informe seu nome completo.');
        if (campoNome) {
          campoNome.setAttribute('aria-invalid', 'true');
          campoNome.focus();
        }
        return false;
      }

      estado.nome = nome;
      estado.observacoes = campoObs ? campoObs.value.trim() : '';
      if (campoNome) campoNome.removeAttribute('aria-invalid');
      U.guardarNome(nome);
      return true;
    }

    return true;
  }

  /* ------------------------------------------------------------------------
     Eventos
     ------------------------------------------------------------------------ */

  if (btnContinuar) {
    btnContinuar.addEventListener('click', function () {
      if (!validarEtapa()) return;
      if (etapa === 4) desenharResumo();
      irPara(etapa + 1);
    });
  }

  if (btnVoltar) {
    btnVoltar.addEventListener('click', function () {
      irPara(etapa - 1);
    });
  }

  rota.addEventListener('submit', function (evento) {
    evento.preventDefault();
    if (btnContinuar && !btnContinuar.hidden) btnContinuar.click();
  });

  passos.forEach(function (passo) {
    passo.addEventListener('click', function () {
      const numero = Number(passo.dataset.passo);
      if (numero < etapa) irPara(numero);
    });
  });

  /**
   * Ao completar a data digitada: destaca o dia (quando serve), desliza o
   * carrossel até ele e rola a página até o carrossel. Não avança de etapa:
   * quem segue é o botão Continuar.
   */
  function acompanharDataDigitada(texto) {
    const iso = brParaIso(texto);

    if (!iso) {
      mostrarErro(2, 'Data inválida. Digite no formato dd/mm/aaaa.');
      return;
    }

    const indice = blocosDeDias.findIndex(function (bloco) {
      return bloco.dias.some(function (data) {
        return U.toISO(data) === iso;
      });
    });

    const data = U.parseISO(iso);
    const serve =
      U.diaAberto(data) &&
      iso >= U.hojeISO() &&
      (!limiteMaximo || iso <= limiteMaximo);

    if (serve) {
      /* marca o dia em dourado e desliza até ele */
      escolherData(iso);
    } else {
      if (indice >= 0 && diasRapidos) deslizarAte(indice * diasRapidos.clientWidth);

      if (!U.diaAberto(data)) {
        mostrarErro(2, 'Não há atendimento nesse dia. Escolha outra data.');
      } else if (iso < U.hojeISO()) {
        mostrarErro(2, 'Essa data já passou. Escolha uma data futura.');
      } else {
        mostrarErro(2, 'Escolha uma data dentro dos próximos ' + F.agenda.diasAFrente + ' dias.');
      }
    }

    if (indice >= 0) {
      const carrossel = document.querySelector('.day-carousel');
      if (carrossel) {
        carrossel.scrollIntoView({
          behavior: reduzirMovimento() ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  }

  if (campoData) {
    campoData.addEventListener('input', function () {
      /* aceita só números e vai montando dd/mm/aaaa; data colada em ISO passa direto */
      if (!/^\d{4}-\d{2}-\d{2}$/.test(campoData.value)) {
        campoData.value = formatarDataTexto(campoData.value);
      }
      limparErros();

      if (campoData.value.length === 10) acompanharDataDigitada(campoData.value);
    });
  }

  /* Carrossel de dias: rolagem nativa no toque, arrasto no mouse */
  if (diasRapidos) {
    /* Se a pessoa tocar/rolar no meio do deslize automático, o deslize para. */
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (nome) {
      diasRapidos.addEventListener(nome, cancelarDeslize, { passive: true });
    });

    diasRapidos.addEventListener(
      'scroll',
      function () {
        if (quadroDeRolagem) return;
        quadroDeRolagem = window.requestAnimationFrame(function () {
          quadroDeRolagem = null;
          const largura = diasRapidos.clientWidth || 1;
          const indice = Math.round(diasRapidos.scrollLeft / largura);
          if (indice !== paginaAtual) atualizarPagina(indice);
        });
      },
      { passive: true }
    );

    /* O clique só continua indo para o botão do dia quando o ponteiro não
       arrastou. Por isso não usamos setPointerCapture: ele redirecionaria o
       evento de clique para o trilho e nenhum dia seria selecionado. */
    diasRapidos.addEventListener('pointerdown', function (evento) {
      if (evento.pointerType !== 'mouse' || evento.button !== 0) return;
      arrasto = { x: evento.clientX, scroll: diasRapidos.scrollLeft, moveu: false, id: evento.pointerId };
    });

    window.addEventListener('pointermove', function (evento) {
      if (!arrasto || evento.pointerId !== arrasto.id) return;

      const dx = evento.clientX - arrasto.x;
      if (!arrasto.moveu) {
        if (Math.abs(dx) < 6) return;
        arrasto.moveu = true;
        diasRapidos.classList.add('is-dragging');
      }

      evento.preventDefault();
      diasRapidos.scrollLeft = arrasto.scroll - dx;
    });

    function encerrarArrasto(evento) {
      if (!arrasto || (evento && evento.pointerId !== arrasto.id)) return;

      const moveu = arrasto.moveu;
      arrasto = null;
      diasRapidos.classList.remove('is-dragging');

      if (!moveu) return; /* clique normal: o botão do dia recebe o evento */

      ignorarCliqueAte = Date.now() + 400;
      irParaPagina(Math.round(diasRapidos.scrollLeft / (diasRapidos.clientWidth || 1)));
    }

    window.addEventListener('pointerup', encerrarArrasto);
    window.addEventListener('pointercancel', encerrarArrasto);
  }

  if (setaAnterior) {
    setaAnterior.addEventListener('click', function () {
      irParaPagina(paginaAtual - 1);
    });
  }

  if (setaProximo) {
    setaProximo.addEventListener('click', function () {
      irParaPagina(paginaAtual + 1);
    });
  }

  if (campoNome) {
    campoNome.addEventListener('input', function () {
      if (campoNome.value.trim().length >= 3) {
        campoNome.removeAttribute('aria-invalid');
      }
    });
  }

  if (linkWhats) {
    linkWhats.addEventListener('click', function (evento) {
      if (!estado.servico || !estado.data || !estado.hora || !estado.nome) {
        evento.preventDefault();
        irPara(1);
        return;
      }

      if (salvo) return;
      salvo = true;

      const servico = U.servicoPorId(estado.servico);

      U.salvarAgendamento({
        nome: estado.nome,
        servicoId: estado.servico,
        servicoNome: servico ? servico.nome : estado.servico,
        preco: servico ? servico.preco : null,
        data: estado.data,
        hora: estado.hora,
        observacoes: estado.observacoes,
        criadoEm: new Date().toISOString(),
        status: 'aguardando',
      });

      desenharMeusPedidos();

      /* O link é atualizado de novo para garantir os dados mais recentes */
      linkWhats.href = F.whatsapp.montarLink({
        nome: estado.nome,
        servico: servico,
        data: estado.data,
        hora: estado.hora,
        observacoes: estado.observacoes,
      });
    });
  }

  /* ------------------------------------------------------------------------
     Inicialização
     ------------------------------------------------------------------------ */

  function iniciar() {
    desenharServicos();
    limitesDeData();
    desenharDias();
    desenharMeusPedidos();

    if (campoNome) {
      const nomeSalvo = U.ultimoNome();
      if (nomeSalvo) campoNome.value = nomeSalvo;
    }

    /* Permite chegar com ?servico=id vindo dos cards */
    const parametros = new URLSearchParams(window.location.search);
    const servicoNaUrl = parametros.get('servico');

    if (servicoNaUrl && U.servicoPorId(servicoNaUrl)) {
      estado.servico = servicoNaUrl;
      const input = document.querySelector('input[name="servico"][value="' + servicoNaUrl + '"]');
      if (input) input.checked = true;
      etapa = 2;
    }

    atualizarPassos();
    if (etapa === 2) {
      anunciar('Serviço escolhido. Agora escolha a data.');
    }
  }

  iniciar();
})();
