import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  marca: 'Pousada',
  quartos: 'Quartos',
  oLugar: 'O lugar',
  comoChegar: 'Como chegar',
  contato: 'Falar com a loja',
  titulo: 'Um fim de semana na serra.',
  apoio: 'Café da manhã incluso.',
  verQuartos: 'Ver quartos',
  chegada: 'Chegada',
  diaDaChegada: 'Sexta, 12',
  saida: 'Saída',
  diaDaSaida: 'Domingo, 14',
  pessoas: 'Pessoas',
  quantas: '2 adultos',
  verDatas: 'Ver datas',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    marca: 'Inn',
    quartos: 'Rooms',
    oLugar: 'The place',
    comoChegar: 'Directions',
    contato: 'Talk to the store',
    titulo: 'A weekend in the mountains.',
    apoio: 'Breakfast included.',
    verQuartos: 'See rooms',
    chegada: 'Check-in',
    diaDaChegada: 'Friday 12',
    saida: 'Check-out',
    diaDaSaida: 'Sunday 14',
    pessoas: 'Guests',
    quantas: '2 adults',
    verDatas: 'See dates',
  },
};
