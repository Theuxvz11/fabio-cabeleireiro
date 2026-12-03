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

  function limitesDeData() {
    const hoje = new Date();
    const limite = U.somarDias(hoje, F.agenda.diasAFrente);
    if (campoData) {
      campoData.min = U.toISO(hoje);
      campoData.max = U.toISO(limite);
    }
  }

  function desenharDiasRapidos() {
    if (!diasRapidos) return;
    diasRapidos.innerHTML = '';

    let cursor = new Date();
    let exibidos = 0;
    let guarda = 0;

    while (exibidos < 12 && guarda < F.agenda.diasAFrente + 7) {
      guarda += 1;

      if (U.diaAberto(cursor)) {
        const iso = U.toISO(cursor);
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'quick-day';
        botao.dataset.dia = iso;
        botao.setAttribute('aria-pressed', estado.data === iso ? 'true' : 'false');
        botao.innerHTML =
          '<span class="quick-day__week">' + U.diaSemanaCurto(cursor) + '</span>' +
          '<span class="quick-day__num">' + String(cursor.getDate()).padStart(2, '0') + '</span>' +
          '<span class="quick-day__month">' + U.mesCurto(cursor) + '</span>';

        botao.addEventListener('click', function () {
          escolherData(iso);
        });

        diasRapidos.appendChild(botao);
        exibidos += 1;
      }

      cursor = U.somarDias(cursor, 1);
    }
  }

  function escolherData(iso) {
    const data = U.parseISO(iso);
    estado.data = iso;
    estado.hora = null;

    if (campoData) campoData.value = iso;

    if (diasRapidos) {
      Array.from(diasRapidos.children).forEach(function (botao) {
        botao.setAttribute('aria-pressed', botao.dataset.dia === iso ? 'true' : 'false');
      });
    }

    if (!U.diaAberto(data)) {
      estado.data = null;
      mostrarErro(2, 'Não há atendimento nesse dia. Escolha outra data.');
      return;
    }

    limparErros();
    desenharHorarios();
  }

  /* ------------------------------------------------------------------------
     Etapa 3 — horários
     ------------------------------------------------------------------------ */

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
      listaHorarios.innerHTML =
        '<div class="empty-state">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>' +
          '<strong>Sem horários neste dia</strong>' +
          '<p>Escolha outra data — ou fale com o Fábio pelo WhatsApp para combinar um horário.</p>' +
        '</div>';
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
      if (!campoData || !campoData.value) {
        mostrarErro(2, 'Escolha uma data para continuar.');
        return false;
      }

      const iso = campoData.value;
      const data = U.parseISO(iso);

      if (!U.diaAberto(data)) {
        mostrarErro(2, 'Não há atendimento nesse dia. Escolha outra data.');
        return false;
      }

      if (iso < U.hojeISO()) {
        mostrarErro(2, 'Essa data já passou. Escolha uma data futura.');
        return false;
      }

      estado.data = iso;
      return true;
    }

    if (etapa === 3) {
      if (!estado.hora) {
        mostrarErro(3, 'Escolha um horário para continuar.');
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

  if (campoData) {
    campoData.addEventListener('change', function () {
      if (!campoData.value) return;
      escolherData(campoData.value);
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
    desenharDiasRapidos();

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
