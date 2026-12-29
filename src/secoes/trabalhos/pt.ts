export const trabalhos = {
  apoio: 'Escolha o tipo e abra o site de cada trabalho.',
  categorias: {
    sistemas: 'Sistemas',
    aplicativos: 'Aplicativos',
    sites: 'Sites',
    paineis: 'Painéis',
    atendimento: 'Atendimento',
  },
  // O {n} é a quantidade.
  contagem: { um: '1 trabalho', varios: '{n} trabalhos' },
  selo: 'Projeto demonstrativo',
  grupo: 'Escolher o tipo de trabalho',
  // A chave é o nome da tela de exemplo de cada um.
  itens: {
    oficina: {
      nome: 'Sistema da oficina',
      frase: 'Os carros no pátio, as entregas do dia e as peças em falta.',
    },
    sistema: { nome: 'Pedidos da loja', frase: 'Cada pedido, do orçado ao entregue.' },
    integra: {
      nome: 'Venda e financeiro juntos',
      frase: 'A venda no celular já aparece no financeiro.',
    },
    app: { nome: 'Visitas da equipe', frase: 'O registro com foto e assinatura, na hora.' },
    rotina: { nome: 'Abertura da loja', frase: 'A lista do dia, conferida no celular.' },
    site: {
      nome: 'Loja de móveis',
      frase: 'O catálogo com preços e um botão para falar com a loja.',
    },
    pousada: { nome: 'Pousada na serra', frase: 'As datas, os quartos e o contato.' },
    cafe: { nome: 'Cafeteria', frase: 'O cardápio e o pedido em uma página.' },
    painel: { nome: 'Vendas da semana', frase: 'Quanto vendeu, em que dia e por onde.' },
    producao: { nome: 'Produção do dia', frase: 'O que saiu e quanto falta para a meta.' },
    atendimento: {
      nome: 'Horário marcado',
      frase: 'O cliente pergunta, escolhe a hora e pronto.',
    },
    pizza: {
      nome: 'Pedido da pizzaria',
      frase: 'O pedido anotado e confirmado na conversa.',
    },
  },
} as const;
