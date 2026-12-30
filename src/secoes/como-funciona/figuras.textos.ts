import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  nome: 'Marina',
  quando: 'agora',
  // Uma frase só, nas duas linhas do balão.
  recado: ['A equipe anota', 'tudo no papel.'],
  proposta: 'Proposta',
  itens: [
    { item: 'Escopo', estado: 'definido' },
    { item: 'Prazo', estado: 'na data' },
    { item: 'Preço', estado: 'fechado' },
  ],
  aceitar: 'Aceitar',
  previa: 'Prévia da semana',
  pedidos: 'Pedidos',
  novo: 'Novo',
  montando: 'Montando',
  noAr: 'No ar',
  equipe: 'Equipe treinada',
  codigo: 'Código entregue',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    nome: 'Marina',
    quando: 'now',
    recado: ['The team writes', 'it all on paper.'],
    proposta: 'Proposal',
    itens: [
      { item: 'Scope', estado: 'defined' },
      { item: 'Timeline', estado: 'set' },
      { item: 'Price', estado: 'fixed' },
    ],
    aceitar: 'Accept',
    previa: 'Preview of the week',
    pedidos: 'Orders',
    novo: 'New',
    montando: 'In progress',
    noAr: 'Live',
    equipe: 'Team trained',
    codigo: 'Code delivered',
  },
};
