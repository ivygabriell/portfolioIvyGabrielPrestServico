import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  empresa: 'Sua empresa',
  produtos: 'Produtos',
  sobre: 'Sobre',
  contato: 'Contato',
  falar: 'Falar com a loja',
  titulo: 'Móveis feitos para a sua casa.',
  apoio: 'Madeira maciça, sob encomenda.',
  verCatalogo: 'Ver catálogo',
  poltrona: 'Poltrona',
  precoDaPoltrona: 'R$ 890',
  luminaria: 'Luminária',
  precoDaLuminaria: 'R$ 210',
  vaso: 'Vaso',
  precoDoVaso: 'R$ 75',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    empresa: 'Your company',
    produtos: 'Products',
    sobre: 'About',
    contato: 'Contact',
    falar: 'Talk to the store',
    titulo: 'Furniture made for your home.',
    apoio: 'Solid wood, made to order.',
    verCatalogo: 'See catalog',
    poltrona: 'Armchair',
    precoDaPoltrona: 'R$ 890',
    luminaria: 'Lamp',
    precoDaLuminaria: 'R$ 210',
    vaso: 'Plant',
    precoDoVaso: 'R$ 75',
  },
};
