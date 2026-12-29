import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  pedidos: 'Pedidos',
  abrir: 'Abrir',
  editar: 'Editar',
  filtro: 'Filtro',
  sair: 'Sair',
  codigo: 'Cód',
  cliente: 'Cliente',
  total: 'Total',
  situacao: 'Sit',
  marina: 'Marina',
  aprovado: 'AP',
  otavio: 'Otávio',
  emAnalise: 'AN',
  padaria: 'Pad. Sol',
  julia: 'Júlia',
  entregue: 'EN',
} as const;

/** Só os do sistema antigo. Os do novo são os da tela do sistema. */
export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    pedidos: 'Orders',
    abrir: 'Open',
    editar: 'Edit',
    filtro: 'Filter',
    sair: 'Exit',
    codigo: 'Code',
    cliente: 'Customer',
    total: 'Total',
    situacao: 'Status',
    marina: 'Marina',
    aprovado: 'AP',
    otavio: 'Otávio',
    emAnalise: 'RV',
    padaria: 'Pad. Sol',
    julia: 'Júlia',
    entregue: 'DL',
  },
};
