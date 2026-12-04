# Fábio Cabeleireiro

Site de agendamento para o **Fábio Cabeleireiro** — preto, dourado e branco.
HTML, CSS e JavaScript puros: sem React, sem build, sem `npm install`.

A cliente escolhe o serviço, o dia e o horário, informa o nome e o site abre o
WhatsApp com a mensagem pronta. A confirmação é feita na conversa.

## Como abrir

O site está publicado em **https://theuxvz11.github.io/fabio-cabeleireiro/**

Hospedagem: **GitHub Pages**, direto da branch `main`, sem servidor próprio.
Cada `git push` publica uma versão nova em cerca de 1 minuto.

Para editar, abra `index.html` no navegador (o site é estático, sem build e sem
dependências) ou use a extensão Live Server do VS Code. Só o `localStorage` muda
de comportamento com `file://`; no site publicado ele funciona normalmente.

### Publicar uma alteração

```bat
git add -A
git commit -m "descreva a mudanca"
git push
```

Se a página não atualizar na hora, espere o build em
*Settings → Pages* terminar e recarregue com `Ctrl+F5`.

## Estrutura

```
fabio-cabeleireiro/
├── index.html            # início
├── servicos.html         # todos os serviços, com filtro
├── agendamento.html      # assistente em 5 etapas
├── contato.html          # contato, endereço, horários
├── css/
│   ├── reset.css         # reset base (do design system Astryx)
│   ├── style.css         # tokens, tipografia, botões, cabeçalho, rodapé
│   ├── home.css          # só a página inicial
│   ├── servicos.css      # cards de serviço e filtros
│   ├── agendamento.css   # assistente de agendamento
│   └── contato.css       # página de contato
├── js/
│   ├── config.js         # ⚠️ todo o conteúdo do negócio fica aqui
│   ├── utils.js          # datas, horários, preços, localStorage
│   ├── main.js           # menu, cabeçalho, links do WhatsApp
│   ├── servicos.js       # monta os cards e o filtro
│   ├── whatsapp.js       # monta a mensagem e o link do WhatsApp
│   └── agendamento.js    # o assistente de 5 etapas
└── assets/
    ├── logo.svg
    └── imagens/          # placeholders em SVG (troque pelas fotos)
```

## O que editar

Quase tudo está em **`js/config.js`**:

| Campo | O que muda |
|---|---|
| `whatsapp.numero` | Número que recebe os agendamentos (formato `55DDDNÚMERO`) |
| `whatsapp.exibicao` | Número como aparece na tela |
| `contato.endereco` | Endereço do salão |
| `contato.instagram` / `instagramUrl` | Instagram |
| `agenda.diasAbertos` | Dias de funcionamento (`0` = domingo … `6` = sábado) |
| `agenda.faixas` | Faixas de atendimento, ex.: `[['09:00','12:00'],['13:30','19:00']]` |
| `agenda.intervaloMinutos` | Intervalo entre horários (30) |
| `agenda.diasAFrente` | Até quantos dias a cliente pode agendar (360 = 1 ano) |
| `agenda.bloquearRepetidos` | `true` = horário já pedido neste navegador aparece como “aguardando” |
| `servicos` | Nome, categoria, preço, duração, descrição, imagem e destaque |

Os preços, durações e horários atuais são **provisórios** e estão marcados como
referência no site. Troque pelos valores reais do salão.

### Fotos

Os arquivos em `assets/imagens/` são placeholders. Para usar fotos reais,
substitua os arquivos mantendo os mesmos nomes (ou ajuste o caminho `imagem` de
cada serviço em `config.js`). Formato recomendado: JPG/WebP, 800×600, até 200 KB.
A foto do topo é `assets/imagens/hero.svg` (recomendado 900×1100).

## Como funciona o agendamento

1. **Serviço** — o valor e a duração definem quantos horários cabem no dia.
2. **Data** — carrossel de 30 dias por página, até 1 ano à frente; de segunda a
   sábado (domingo aparece como “fechado”). Arraste para o lado ou use as
   bolinhas para trocar de página.
3. **Horário** — gerado a partir das faixas de atendimento, já descontando a
   duração do serviço (não oferece horário que passe do fechamento).
4. **Nome** — obrigatório; observações são opcionais.
5. **Confirmação** — resumo com botão de editar e o link do WhatsApp.

A mensagem enviada é montada em `js/whatsapp.js`:

```
Olá! Gostaria de agendar um horário 💕

👤 Nome: Maria Silva
💇 Serviço: Corte Feminino
💰 Valor: R$ 90
⏱️ Duração: 1h
📅 Data: 05/12/2026 (sexta-feira)
🕐 Horário: 14:30
📝 Observações: ...

Gostaria de confirmar esse agendamento.
```

## Limites desta versão

- **Não existe agenda compartilhada.** O site não sabe o que já foi reservado;
  quem confirma é o Fábio, no WhatsApp.
- O `localStorage` guarda apenas os pedidos feitos **naquele navegador**, para
  evitar pedido repetido. Não é visível para o salão e não bloqueia outras
  clientes. Para desligar: `agenda.bloquearRepetidos = false`.
- Sem login, sem banco de dados, sem painel administrativo.

Para agenda real seria necessário um backend (Google Sheets/Calendar ou um
servidor próprio) — o site já está separado para receber isso depois.

## Acessibilidade e qualidade

- Navegação por teclado, foco visível, `aria-live` nas mudanças de etapa.
- Contraste alto (texto claro sobre preto) e alvos de toque de pelo menos 44 px.
- Respeita `prefers-reduced-motion`.
- Layout responsivo de 360 px a telas grandes.
