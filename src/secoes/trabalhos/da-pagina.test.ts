// @vitest-environment jsdom
// A lista que o navegador lê do HTML pronto é a mesma que o build pôs lá (R-17, R-03).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it, vi } from 'vitest';
import { gerarPaginas } from '../../gerar';
import { pt } from '../../textos/pt';
import { ListaDaPagina, lerLista, montarLista } from './da-pagina';
import { LISTA, type Categoria } from './lista.textos';
import { Trabalhos } from './Trabalhos';

// No jsdom, SSR é falso, e as telas de exemplo esperariam para sempre.
vi.stubEnv('SSR', true);

const ARQUIVOS = { pt: '/pt.js', en: '/en.js', abertura: '/abertura.js', estilo: '/estilo.css' };
let paginas: Awaited<ReturnType<typeof gerarPaginas>>;
beforeAll(async () => {
  paginas = await gerarPaginas(ARQUIVOS);
});
const abrir = (arquivo: string) =>
  new DOMParser().parseFromString(paginas.get(arquivo) ?? '', 'text/html');

it('R-17: em português, o navegador lê do HTML a mesma lista do build', () => {
  expect(lerLista(abrir('index.html'))).toEqual(montarLista(LISTA, 'pt-BR'));
});

it('R-17: em inglês, o navegador lê do HTML a mesma lista do build', () => {
  expect(lerLista(abrir('en/index.html'))).toEqual(montarLista(LISTA, 'en'));
});

it('R-17: a página sem Trabalhos dá uma lista vazia', () => {
  expect(lerLista(abrir('404.html'))).toEqual([]);
});

const COM_E_SEM: Categoria[] = [
  {
    id: 'sites',
    cor: 'laranja',
    trabalhos: [
      {
        tela: 'site',
        endereco: 'https://loja.example/',
        textos: { 'pt-BR': { nome: 'Loja', frase: 'Uma.' }, en: { nome: 'Store', frase: 'One.' } },
      },
      {
        tela: 'cafe',
        endereco: '',
        textos: {
          'pt-BR': { nome: 'Café', frase: 'Duas.' },
          en: { nome: 'Coffee', frase: 'Two.' },
        },
      },
    ],
  },
];

it('R-17: a lista traz também o que não tem endereço, na língua da página', () => {
  expect(montarLista(COM_E_SEM, 'en')).toEqual([
    {
      id: 'sites',
      cor: 'laranja',
      trabalhos: [
        { tela: 'site', endereco: 'https://loja.example/', nome: 'Store', frase: 'One.' },
        { tela: 'cafe', endereco: '', nome: 'Coffee', frase: 'Two.' },
      ],
    },
  ]);
});

it('R-17: o endereço de cada trabalho volta do HTML como estava, e o vazio continua vazio', () => {
  const lista = montarLista(COM_E_SEM, 'pt-BR');
  document.body.innerHTML = renderToStaticMarkup(
    createElement(ListaDaPagina, { value: lista }, createElement(Trabalhos, { textos: pt })),
  );
  expect(lista[0]?.trabalhos.map(({ endereco }) => endereco)).toEqual([
    'https://loja.example/',
    '',
  ]);
  expect(lerLista(document)).toEqual(lista);
});

it('R-17: todo endereço da lista está vazio ou é completo, com https', () => {
  const enderecos = LISTA.flatMap(({ trabalhos }) => trabalhos.map(({ endereco }) => endereco));
  expect(enderecos.filter((endereco) => !/^(https:\/\/[^ ]+)?$/.test(endereco))).toEqual([]);
});
