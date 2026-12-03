/* ==========================================================================
   Mensagem e link do WhatsApp
   O site só organiza as informações; a confirmação acontece na conversa.
   ========================================================================== */

(function () {
  const F = window.FABIO;
  const U = F.utils;

  function montarMensagem(dados) {
    const linhas = [
      'Olá! Gostaria de agendar um horário 💕',
      '',
      '👤 Nome: ' + dados.nome,
      '💇 Serviço: ' + dados.servico.nome,
      '💰 Valor: ' + U.preco(dados.servico.preco),
      '⏱️ Duração: ' + U.duracao(dados.servico.duracao),
      '📅 Data: ' + U.dataCurta(dados.data) + ' (' + U.dataLonga(dados.data).split(',')[0] + ')',
      '🕐 Horário: ' + dados.hora,
    ];

    if (dados.observacoes) {
      linhas.push('📝 Observações: ' + dados.observacoes);
    }

    linhas.push('');
    linhas.push('Gostaria de confirmar esse agendamento.');

    return linhas.join('\n');
  }

  function montarLink(dados) {
    return 'https://wa.me/' + F.whatsapp.numero + '?text=' + encodeURIComponent(montarMensagem(dados));
  }

  window.FABIO.whatsapp.montarMensagem = montarMensagem;
  window.FABIO.whatsapp.montarLink = montarLink;
})();
