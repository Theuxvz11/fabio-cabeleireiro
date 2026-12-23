/* ==========================================================================
   Utilidades compartilhadas: datas, horários, preços e armazenamento local
   ========================================================================== */

(function () {
  const F = window.FABIO;
  const agenda = F.agenda;

  const fmtMoeda = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const fmtDataLonga = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const fmtDataCurta = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const fmtDiaSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const fmtMes = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
  const fmtMesLongo = new Intl.DateTimeFormat('pt-BR', { month: 'long' });

  function preco(valor) {
    return fmtMoeda.format(valor);
  }

  function duracao(minutos) {
    if (minutos < 60) return minutos + ' min';
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m ? h + 'h' + String(m).padStart(2, '0') : h + 'h';
  }

  function parseISO(iso) {
    const [ano, mes, dia] = iso.split('-').map(Number);
    return new Date(ano, mes - 1, dia);
  }

  function toISO(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return ano + '-' + mes + '-' + dia;
  }

  function hojeISO() {
    return toISO(new Date());
  }

  function dataLonga(iso) {
    if (!iso) return '';
    return fmtDataLonga.format(parseISO(iso));
  }

  function dataCurta(iso) {
    if (!iso) return '';
    return fmtDataCurta.format(parseISO(iso));
  }

  function diaSemanaCurto(data) {
    return fmtDiaSemana.format(data).replace('.', '').toUpperCase();
  }

  function mesCurto(data) {
    return fmtMes.format(data).replace('.', '').toUpperCase();
  }

  function mesLongo(data) {
    const nome = fmtMesLongo.format(data);
    return nome.charAt(0).toUpperCase() + nome.slice(1);
  }

  function mesAno(data) {
    return mesLongo(data) + ' ' + data.getFullYear();
  }

  function somarDias(data, dias) {
    const nova = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    nova.setDate(nova.getDate() + dias);
    return nova;
  }

  function diaAberto(data) {
    return agenda.diasAbertos.indexOf(data.getDay()) !== -1;
  }

  function minutosDeHora(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function horaDeMinutos(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  /**
   * Lista de horários possíveis para um dia, já descontando a duração
   * do serviço para não oferecer um horário que passe do fechamento.
   */
  function horariosDoDia(iso, duracaoServico) {
    const data = parseISO(iso);
    if (!diaAberto(data)) return [];

    const agora = new Date();
    const limiteHoje = agora.getHours() * 60 + agora.getMinutes() + 30;
    const ehHoje = iso === hojeISO();

    const horarios = [];
    const passo = agenda.intervaloMinutos;
    const duracaoMin = duracaoServico || passo;

    agenda.faixas.forEach(function (faixa) {
      const inicio = minutosDeHora(faixa[0]);
      const fim = minutosDeHora(faixa[1]);

      for (let t = inicio; t + duracaoMin <= fim; t += passo) {
        if (ehHoje && t < limiteHoje) continue;
        horarios.push(horaDeMinutos(t));
      }
    });

    return horarios;
  }

  function servicoPorId(id) {
    return F.servicos.find(function (s) {
      return s.id === id;
    }) || null;
  }

  /* ------------------------------------------------------------------------
     Armazenamento local — só para lembrar pedidos feitos neste navegador
     ------------------------------------------------------------------------ */

  const CHAVE = 'fabio.agendamentos.v1';
  const CHAVE_NOME = 'fabio.ultimoNome.v1';

  function lerJSON(chave, padrao) {
    try {
      const bruto = window.localStorage.getItem(chave);
      return bruto ? JSON.parse(bruto) : padrao;
    } catch (erro) {
      return padrao;
    }
  }

  function gravarJSON(chave, valor) {
    try {
      window.localStorage.setItem(chave, JSON.stringify(valor));
    } catch (erro) {
      /* navegador sem armazenamento — segue sem lembrar */
    }
  }

  function agendamentosSalvos() {
    const lista = lerJSON(CHAVE, []);
    return Array.isArray(lista) ? lista : [];
  }

  function salvarAgendamento(dados) {
    const lista = agendamentosSalvos();
    lista.push(dados);
    gravarJSON(CHAVE, lista);
  }

  function removerAgendamento(indice) {
    const lista = agendamentosSalvos();
    if (indice < 0 || indice >= lista.length) return;
    lista.splice(indice, 1);
    gravarJSON(CHAVE, lista);
  }

  function estaOcupado(iso, hora) {
    if (!agenda.bloquearRepetidos) return false;
    return agendamentosSalvos().some(function (item) {
      return item.data === iso && item.hora === hora;
    });
  }

  function ultimoNome() {
    return lerJSON(CHAVE_NOME, '') || '';
  }

  function guardarNome(nome) {
    gravarJSON(CHAVE_NOME, nome);
  }

  window.FABIO.utils = {
    preco: preco,
    duracao: duracao,
    parseISO: parseISO,
    toISO: toISO,
    hojeISO: hojeISO,
    dataLonga: dataLonga,
    dataCurta: dataCurta,
    diaSemanaCurto: diaSemanaCurto,
    mesCurto: mesCurto,
    mesLongo: mesLongo,
    mesAno: mesAno,
    somarDias: somarDias,
    diaAberto: diaAberto,
    horariosDoDia: horariosDoDia,
    servicoPorId: servicoPorId,
    agendamentosSalvos: agendamentosSalvos,
    salvarAgendamento: salvarAgendamento,
    removerAgendamento: removerAgendamento,
    estaOcupado: estaOcupado,
    ultimoNome: ultimoNome,
    guardarNome: guardarNome,
  };
})();
