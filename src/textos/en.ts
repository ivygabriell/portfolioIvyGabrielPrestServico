import type { Textos } from './tipos';

export const en: Textos = {
  lang: 'en',
  titulo: 'Ivy Gabriel · AI, automation, systems and websites for companies',
  descricao:
    'I’m a Software Engineer. I build AI, automation, systems and websites for your company. Start with a 30-minute conversation on WhatsApp.',
  pular: 'Skip to content',
  botaoDoMenu: 'Menu',
  secoes: {
    servicos: 'Services',
    ia: 'AI',
    como: 'How it works',
    medida: 'Custom built',
    trabalhos: 'Work',
    quem: 'About me',
    duvidas: 'Questions',
  },
  comecar: "Let's get started",
  linhaDoTopo: 'A 30-minute conversation on WhatsApp.',
  linhaDaChamada: 'On WhatsApp.',
  mensagem: "Hi, Ivy! I'd like to book a conversation about my company.",
  aviso: 'WhatsApp will open here with the message ready.',
  rodape: { whatsapp: 'WhatsApp', cidade: 'Anápolis, Brazil', direitos: '© 2026 Ivy Gabriel' },
  temaEscuro: 'Dark theme',
  leitor: {
    logo: 'Ivy Gabriel, home',
    menu: 'Sections',
    logoDoRodape: 'Ivy Gabriel, back to top',
    menuDoRodape: 'Site sections',
  },
  topo: {
    frase: ['I build', 'the app', 'your company needs.'],
    palavras: ['the app', 'the system', 'the website', 'the automation', 'the AI'],
    nomes: ['App', 'System', 'Website', 'Automation', 'AI'],
    usos: [
      'For your team or your customers to use on their phones.',
      'To bring orders, records and processes together.',
      'To present your company and receive inquiries.',
      'So repetitive work runs on its own.',
      "To find answers in your company's documents.",
    ],
    marca: 'Sample screens',
    telas: {
      aplicativo: ['Today', 'Visit', 'Delivery', 'Meeting', 'Schedule'],
      sistema: ['Orders', 'Order 101', 'Approved', 'In review'],
      site: ['your company', 'Your company online.', 'Get in touch'],
      automacao: ['Order comes in', 'Stock is checked', 'Customer is told'],
      ia: [
        'Which contracts expire this month?',
        'Two. The first expires on the 12th.',
        'contracts.pdf',
      ],
    },
    foto: 'Foto de Ivy Gabriel de perfil',
  },
  servicos: {
    apoio: 'Which of these do you hear at your company?',
    itens: [
      {
        frase: '“The team writes it down on paper.”',
        resumo: 'An app to record things on the spot, by phone.',
        exemplos: ['Schedule', 'Visits', 'Orders'],
      },
      {
        frase: '“Everyone has their own spreadsheet.”',
        resumo: "A system with your company's information in one place.",
        exemplos: ['Orders', 'Customers', 'Stock'],
      },
      {
        frase: "“Customers can't find us.”",
        resumo: 'A website that shows what you sell and receives inquiries.',
        exemplos: ['Company page', 'Catalog', 'Contact'],
      },
      {
        frase: '“The same copy and paste every day.”',
        resumo: 'Automation that passes information along, with no retyping.',
        exemplos: ['Notices', 'Records', 'Reports'],
      },
      {
        frase: '“No one can find the document.”',
        resumo: "An AI that answers from your company's documents.",
        exemplos: ['Contracts', 'Manuals', 'Proposals'],
      },
    ],
    marca: 'Sample scenes',
    cenas: {
      aplicativo: ['Visit', 'Delivery', 'Pickup'],
      sistema: ['sales-2', 'sales-final', 'sales'],
      site: ['your company', 'Products, address and contact'],
      automacao: ['Sale', 'Stock', 'Customer notice', 'Order 101'],
      ia: 'Expires on the 12th.',
    },
  },
  ia: { rotulo: 'AI in your operation' },
  como: [
    { nome: 'Talk', texto: 'You describe the problem in your own words.' },
    { nome: 'Quote', texto: 'You see what will be done and the price before we start.' },
    { nome: 'Build', texto: 'You follow the project as it takes shape.' },
    { nome: 'Delivery', texto: 'You receive the project ready to use.' },
  ],
  medida: {
    razoes: [
      {
        nome: 'Follows your process',
        texto: "Your company doesn't change how it works to fit the tool.",
      },
      { nome: 'Only what you use', texto: 'No spare screens, no features nobody opens.' },
      {
        nome: 'In your own words',
        texto: "The steps, the rules and the terms are your company's.",
      },
    ],
    ressalva: 'If your process is a common one, an off-the-shelf tool may be enough.',
    chave: { pronta: 'Off the shelf', sobMedida: 'Custom built', leitor: 'Show custom built' },
    titulos: { pronta: 'Tool', sobMedida: 'Your auto shop' },
    ficam: [
      { pronta: 'Accounts', sobMedida: 'Cars in the lot' },
      { pronta: 'Events', sobMedida: "Today's deliveries" },
      { pronta: 'Items', sobMedida: 'Missing parts' },
      { pronta: 'Leads', sobMedida: 'Customers' },
    ],
    saem: [
      'Funnel',
      'Lists',
      'Goals',
      'Tickets',
      'Coupons',
      'Wiki',
      'Fleet',
      'Time clock',
      'Kanban',
      'Forums',
      'Chat',
      'Queues',
      'Forms',
      'Plans',
    ],
    marca: "Example: an auto shop's screen",
  },
  quem: {
    apoio: 'One person, from start to finish.',
    passos: [
      { nome: 'Talks', texto: 'You speak directly with me from the first contact on.' },
      { nome: 'Designs', texto: 'The screen starts from the way your team works.' },
      { nome: 'Builds', texto: 'You follow the project as it takes shape.' },
      {
        nome: 'Delivers',
        texto: 'The person who started the project is the one who hands it to you.',
      },
    ],
    foto: 'Photo of Ivy Gabriel',
  },
  duvidas: {
    apoio: 'What people ask before hiring.',
    itens: [
      {
        pergunta: 'How much does it cost?',
        resposta: 'I charge per project. You see the price in the quote, before we start.',
      },
      {
        pergunta: 'How long does it take?',
        resposta: 'It depends on the project. You see the timeline in the quote, before we start.',
      },
      {
        pergunta: 'Do I need to understand technology?',
        resposta:
          'No. You describe the problem in your own words, and I take care of the technical side.',
      },
      {
        pergunta: 'What happens after delivery?',
        resposta: 'Support is available. Its length and scope depend on the contract.',
      },
      {
        pergunta: 'Who owns the code?',
        resposta: "You do. The project's code stays with the client.",
      },
      {
        pergunta: 'What if an off-the-shelf tool solves it?',
        resposta:
          'That can happen. If your process is a common one, an off-the-shelf tool may be enough.',
      },
    ],
  },
  orcamento: { titulo: 'Bring the problem.', apoio: 'The first step is a conversation.' },
  naoEncontrada: {
    titulo: 'Page not found · Ivy Gabriel',
    frase: 'This page doesn’t exist.',
    apoio: 'The address may have changed or contain a typo.',
    botao: 'Back to home',
  },
  outroIdioma: { curto: 'PT', nome: 'Português' },
};
