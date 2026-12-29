import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  titulo: 'Assistente',
  apoio: 'Lê pedidos, estoque e agenda',
  novaPergunta: 'Nova pergunta',
  pergunta: 'O que eu preciso comprar esta semana?',
  resposta: 'Três itens acabam até sexta.',
  madeira: 'Madeira de pinho',
  naQuinta: 'Acaba na quinta',
  verniz: 'Verniz fosco',
  naSexta: 'Acaba na sexta',
  puxadores: 'Puxadores',
  comprar: 'Comprar',
  montar: 'Montar o pedido',
  dados: 'Ver os dados usados',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    titulo: 'Assistant',
    apoio: 'Reads orders, stock and calendar',
    novaPergunta: 'New question',
    pergunta: 'What do I need to buy this week?',
    resposta: 'Three items run out by Friday.',
    madeira: 'Pine wood',
    naQuinta: 'Runs out on Thursday',
    verniz: 'Matte varnish',
    naSexta: 'Runs out on Friday',
    puxadores: 'Handles',
    comprar: 'Buy',
    montar: 'Build the order',
    dados: 'See the data used',
  },
};
