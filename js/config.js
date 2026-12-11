/* ==========================================================================
   FÁBIO CABELEIREIRO — configuração central
   Tudo que é conteúdo do negócio fica aqui. Troque os valores e o site
   inteiro acompanha (serviços, preços, horários, número do WhatsApp).
   ========================================================================== */

window.FABIO = {
  marca: {
    nome: 'FÁBIO',
    complemento: 'CABELEIREIRO',
    slogan: 'Estilo, qualidade e confiança',
    frase: 'Seu visual, nossa inspiração!',
  },

  whatsapp: {
    // Formato internacional, só números: 55 + DDD + número
    numero: '+55 38 99961-8150',
    exibicao: '(38) 99961-8150',
  },

  contato: {
    endereco: 'Endereço do salão — a confirmar',
    cidade: 'Minas Gerais',
    instagram: '@fabiocabeleireiro',
    instagramUrl: 'https://instagram.com/',
  },

  agenda: {
    // 0 = domingo, 1 = segunda ... 6 = sábado
    diasAbertos: [1, 2, 3, 4, 5, 6],
    // Faixas de atendimento. O expediente é a soma delas.
    faixas: [
      ['09:00', '12:00'],
      ['13:30', '19:00'],
    ],
    intervaloMinutos: 30,
    // Quantos dias para frente a cliente pode escolher (360 = 1 ano = 12 páginas de 30 dias)
    diasAFrente: 360,
    // Se true, um horário já pedido neste navegador aparece como
    // "aguardando confirmação" e não pode ser escolhido de novo.
    // Troque para false para desligar esse comportamento.
    bloquearRepetidos: true,
  },

  servicos: [
    {
      id: 'corte-feminino',
      nome: 'Corte Feminino',
      categoria: 'Feminino',
      preco: 90,
      duracao: 60,
      destaque: true,
      descricao:
        'Corte personalizado para valorizar o formato do seu rosto e o seu estilo, com acabamento na tesoura ou navalha.',
      imagem: 'assets/imagens/corte-feminino.svg',
    },
    {
      id: 'escova',
      nome: 'Escova e Finalização',
      categoria: 'Feminino',
      preco: 60,
      duracao: 45,
      destaque: true,
      descricao:
        'Escova modelada com acabamento profissional para o dia a dia, trabalho ou uma ocasião especial.',
      imagem: 'assets/imagens/escova.svg',
    },
    {
      id: 'hidratacao',
      nome: 'Hidratação',
      categoria: 'Feminino',
      preco: 80,
      duracao: 50,
      destaque: true,
      descricao:
        'Tratamento profundo que devolve brilho, maciez e movimento aos fios ressecados.',
      imagem: 'assets/imagens/hidratacao.svg',
    },
    {
      id: 'coloracao',
      nome: 'Coloração',
      categoria: 'Feminino',
      preco: 180,
      duracao: 120,
      destaque: true,
      descricao:
        'Cobertura de brancos ou mudança de tom com técnica cuidadosa e produtos de qualidade.',
      imagem: 'assets/imagens/coloracao.svg',
    },
    {
      id: 'mechas',
      nome: 'Mechas',
      categoria: 'Feminino',
      preco: 320,
      duracao: 180,
      destaque: true,
      descricao:
        'Luzes e mechas desenhadas para iluminar o rosto com naturalidade, respeitando o seu tom.',
      imagem: 'assets/imagens/mechas.svg',
    },
    {
      id: 'corte-masculino',
      nome: 'Corte Masculino',
      categoria: 'Masculino',
      preco: 50,
      duracao: 30,
      destaque: false,
      descricao:
        'Corte clássico ou moderno, finalizado com atenção aos detalhes e à sua rotina.',
      imagem: 'assets/imagens/corte-masculino.svg',
    },
    {
      id: 'barba',
      nome: 'Barba',
      categoria: 'Masculino',
      preco: 40,
      duracao: 30,
      destaque: false,
      descricao:
        'Modelagem e acabamento da barba com toalha quente, óleo e navalha.',
      imagem: 'assets/imagens/barba.svg',
    },
  ],
};
