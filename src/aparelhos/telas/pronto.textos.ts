import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  marca: 'Logo',
  pagina1: 'Página 1',
  pagina2: 'Página 2',
  botao: 'Botão',
  titulo: 'Seu título aqui',
  saibaMais: 'Saiba mais',
  texto1: 'Texto 1',
  texto2: 'Texto 2',
  texto3: 'Texto 3',
  contato: 'Contato',
  apoio: 'Escreva um texto sobre a sua empresa.',
  imagem: 'Sua imagem',
  escrevaAqui: 'Escreva aqui',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    marca: 'Logo',
    pagina1: 'Page 1',
    pagina2: 'Page 2',
    botao: 'Button',
    titulo: 'Your title here',
    saibaMais: 'Learn more',
    texto1: 'Text 1',
    texto2: 'Text 2',
    texto3: 'Text 3',
    contato: 'Contact',
    apoio: 'Write a text about your company.',
    imagem: 'Your image',
    escrevaAqui: 'Write here',
  },
};
