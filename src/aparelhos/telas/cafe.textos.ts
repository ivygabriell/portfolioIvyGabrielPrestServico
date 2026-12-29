import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  marca: 'Cafeteria',
  cardapio: 'Cardápio',
  titulo: 'Café fresco, aqui na esquina.',
  verCardapio: 'Ver cardápio',
  coado: 'Coado',
  cappuccino: 'Cappuccino',
  bolo: 'Bolo',
  aCasa: 'A casa',
  comoChegar: 'Como chegar',
  contato: 'Falar com a loja',
  horario: 'Aberto das 7h às 19h.',
  precoDoCoado: 'R$ 7',
  precoDoCappuccino: 'R$ 12',
  precoDoBolo: 'R$ 10',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    marca: 'Coffee shop',
    cardapio: 'Menu',
    titulo: 'Fresh coffee, right on the corner.',
    verCardapio: 'See menu',
    coado: 'Filter coffee',
    cappuccino: 'Cappuccino',
    bolo: 'Cake',
    aCasa: 'About us',
    comoChegar: 'Directions',
    contato: 'Talk to the store',
    horario: 'Open 7 am to 7 pm.',
    precoDoCoado: 'R$ 7',
    precoDoCappuccino: 'R$ 12',
    precoDoBolo: 'R$ 10',
  },
};
