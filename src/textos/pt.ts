// Os textos aprovados em processo/textos.md, na ordem de lá. O tests/textos/ compara os dois.
// O que só o leitor de tela lê, e não está lá, fica em "leitor".
export const pt = {
  lang: 'pt-BR',
  titulo: 'Ivy Gabriel · IA, automações, sistemas e sites para empresas',
  descricao:
    'Sou Engenheiro de Software. Construo IA, automações, sistemas e sites para a sua empresa. Comece com uma conversa de 30 minutos pelo WhatsApp.',
  pular: 'Ir para o conteúdo',
  botaoDoMenu: 'Menu',
  // As chaves são os id das seções; o nome é também o título de cada uma, menos o da IA.
  secoes: {
    servicos: 'Serviços',
    ia: 'IA',
    como: 'Como funciona',
    medida: 'Sob medida',
    trabalhos: 'Trabalhos',
    quem: 'Sobre mim',
    duvidas: 'Dúvidas',
  },
  comecar: 'Vamos começar',
  linhaDoTopo: 'Uma conversa de 30 minutos pelo WhatsApp.',
  linhaDaChamada: 'Pelo WhatsApp.',
  mensagem: 'Olá, Ivy! Quero marcar uma conversa sobre a minha empresa.',
  aviso: 'Aqui abre o WhatsApp com a mensagem pronta.',
  rodape: { whatsapp: 'WhatsApp', cidade: 'Anápolis - GO', direitos: '© 2026 Ivy Gabriel' },
  // Também só do leitor de tela, mas está em processo/textos.md.
  temaEscuro: 'Tema escuro',
  leitor: {
    logo: 'Ivy Gabriel, início',
    menu: 'Seções',
    logoDoRodape: 'Ivy Gabriel, voltar ao início',
    menuDoRodape: 'Seções do site',
  },
  topo: {
    // O meio troca pelas palavras.
    frase: ['Construo', 'o aplicativo', 'da sua empresa.'],
    palavras: ['o aplicativo', 'o sistema', 'o site', 'a automação', 'a IA'],
    nomes: ['Aplicativo', 'Sistema', 'Site', 'Automação', 'IA'],
    usos: [
      'Para a equipe ou os clientes usarem no celular.',
      'Para reunir pedidos, cadastros e processos.',
      'Para apresentar a empresa e receber contatos.',
      'Para o trabalho repetido andar por conta própria.',
      'Para achar respostas nos documentos da empresa.',
    ],
    marca: 'Telas de exemplo',
    telas: {
      aplicativo: ['Hoje', 'Visita', 'Entrega', 'Reunião', 'Agendar'],
      sistema: ['Pedidos', 'Pedido 101', 'Aprovado', 'Em análise'],
      site: ['sua empresa', 'Sua empresa na internet.', 'Fale com a gente'],
      automacao: ['Pedido chega', 'Estoque confere', 'Cliente é avisado'],
      ia: [
        'Quais contratos vencem este mês?',
        'Dois. O primeiro vence no dia 12.',
        'contratos.pdf',
      ],
    },
    // Igual nas duas línguas, por escolha da pessoa.
    foto: 'Foto de Ivy Gabriel de perfil',
  },
  servicos: {
    apoio: 'Qual destas frases se ouve na sua empresa?',
    itens: [
      {
        frase: '“A equipe anota no papel.”',
        resumo: 'Um aplicativo para registrar na hora, pelo celular.',
        exemplos: ['Agenda', 'Visitas', 'Pedidos'],
      },
      {
        frase: '“Cada um tem uma planilha.”',
        resumo: 'Um sistema com as informações da empresa em um lugar só.',
        exemplos: ['Pedidos', 'Clientes', 'Estoque'],
      },
      {
        frase: '“O cliente não acha a gente.”',
        resumo: 'Um site que mostra o que a empresa vende e recebe contatos.',
        exemplos: ['Página da empresa', 'Catálogo', 'Contato'],
      },
      {
        frase: '“Todo dia o mesmo copia e cola.”',
        resumo: 'Uma automação que passa a informação adiante, sem digitar de novo.',
        exemplos: ['Avisos', 'Cadastros', 'Relatórios'],
      },
      {
        frase: '“Ninguém acha o documento.”',
        resumo: 'Uma IA que responde com base nos documentos da empresa.',
        exemplos: ['Contratos', 'Manuais', 'Propostas'],
      },
    ],
    marca: 'Cenas de exemplo',
    cenas: {
      aplicativo: ['Visita', 'Entrega', 'Retirada'],
      sistema: ['vendas-2', 'vendas-final', 'vendas'],
      site: ['sua empresa', 'Produtos, endereço e contato'],
      automacao: ['Venda', 'Estoque', 'Aviso ao cliente', 'Pedido 101'],
      ia: 'Vence no dia 12.',
    },
  },
  ia: { rotulo: 'IA na sua operação' },
  como: [
    { nome: 'Conversa', texto: 'Você conta o problema, do seu jeito.' },
    { nome: 'Orçamento', texto: 'Você vê o que será feito e o valor, antes de começar.' },
    { nome: 'Construção', texto: 'Você acompanha o projeto tomando forma.' },
    { nome: 'Entrega', texto: 'Você recebe o projeto pronto para usar.' },
  ],
  medida: {
    razoes: [
      {
        nome: 'Segue o seu processo',
        texto: 'A empresa não muda o jeito de trabalhar para caber na ferramenta.',
      },
      { nome: 'Só o que você usa', texto: 'Sem tela sobrando, sem função que ninguém abre.' },
      {
        nome: 'Com os nomes da casa',
        texto: 'As etapas, as regras e as palavras são as da sua empresa.',
      },
    ],
    ressalva: 'Se o seu processo é comum, uma ferramenta pronta pode bastar.',
    chave: { pronta: 'Pronta', sobMedida: 'Sob medida', leitor: 'Ver sob medida' },
    titulos: { pronta: 'Ferramenta', sobMedida: 'Sua oficina' },
    ficam: [
      { pronta: 'Contas', sobMedida: 'Carros no pátio' },
      { pronta: 'Eventos', sobMedida: 'Entregas de hoje' },
      { pronta: 'Itens', sobMedida: 'Peças em falta' },
      { pronta: 'Leads', sobMedida: 'Clientes' },
    ],
    saem: [
      'Funil',
      'Listas',
      'Metas',
      'Tickets',
      'Cupons',
      'Wiki',
      'Frota',
      'Ponto',
      'Kanban',
      'Fóruns',
      'Chat',
      'Filas',
      'Fichas',
      'Planos',
    ],
    marca: 'Exemplo: a tela de uma oficina',
  },
  quem: {
    apoio: 'Uma pessoa só, do começo ao fim.',
    passos: [
      { nome: 'Conversa', texto: 'Você fala direto comigo, do primeiro contato em diante.' },
      { nome: 'Desenha', texto: 'A tela nasce do jeito como a sua equipe trabalha.' },
      { nome: 'Constrói', texto: 'Você acompanha o projeto tomando forma.' },
      { nome: 'Entrega', texto: 'Quem começou o projeto é quem coloca ele na sua mão.' },
    ],
    foto: 'Foto de Ivy Gabriel',
  },
  duvidas: {
    apoio: 'O que se pergunta antes de contratar.',
    itens: [
      {
        pergunta: 'Quanto custa?',
        resposta: 'Cobro por projeto. Você vê o valor no orçamento, antes de começar.',
      },
      {
        pergunta: 'Quanto tempo leva?',
        resposta: 'Depende do projeto. Você vê o prazo no orçamento, antes de começar.',
      },
      {
        pergunta: 'Preciso entender de tecnologia?',
        resposta: 'Não. Você conta o problema do seu jeito, e eu cuido da parte técnica.',
      },
      {
        pergunta: 'E depois da entrega?',
        resposta: 'Tem suporte. O prazo e o alcance dependem do contrato.',
      },
      {
        pergunta: 'De quem fica o código?',
        resposta: 'É seu. O código do projeto fica com o cliente.',
      },
      {
        pergunta: 'E se uma ferramenta pronta resolver?',
        resposta: 'Pode acontecer. Se o seu processo é comum, uma ferramenta pronta pode bastar.',
      },
    ],
  },
  orcamento: { titulo: 'Traga o problema.', apoio: 'O primeiro passo é uma conversa.' },
  naoEncontrada: {
    titulo: 'Página não encontrada · Ivy Gabriel',
    frase: 'Esta página não existe.',
    apoio: 'O endereço pode ter mudado ou estar com erro.',
    botao: 'Voltar ao início',
  },
  // O link que leva ao outro idioma.
  outroIdioma: { curto: 'EN', nome: 'English' },
} as const;
