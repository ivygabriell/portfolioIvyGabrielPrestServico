// @vitest-environment jsdom
// As categorias, os cartões e o aviso (R-17). O desenho, o teclado e o movimento de verdade estão em
// tests/tela/trabalhos.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { TELAS, type NomeDaTela } from '../../aparelhos/telas';
import { Previa } from '../../previa';
import { ouvirPagina } from '../../som/ouvinte';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { ListaDaPagina, montarLista } from './da-pagina';
import type { Categoria, Trabalho } from './lista.textos';
import { Trabalhos } from './Trabalhos';

// Uma lista só daqui: a do site muda sem mexer nestes testes.
const trabalho = (nome: string, tela: NomeDaTela = 'oficina'): Trabalho => ({
  tela,
  endereco: '',
  textos: {
    'pt-BR': { nome, frase: 'Uma frase.' },
    en: { nome: `${nome} (en)`, frase: 'A line.' },
  },
});
const EXEMPLOS: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: [trabalho('Oficina'), trabalho('Pedidos'), trabalho('Estoque')],
  },
  { id: 'sites', cor: 'laranja', trabalhos: [trabalho('Loja', 'site')] },
  { id: 'paineis', cor: 'lilas', trabalhos: [trabalho('Vendas'), trabalho('Produção')] },
];
const COM_ENDERECO = EXEMPLOS.map((categoria) => ({
  ...categoria,
  trabalhos: categoria.trabalhos.map((cada) => ({
    ...cada,
    endereco: `https://example.com/${cada.textos.en.nome}`,
  })),
}));

let raiz: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // O jsdom não tem os três. Com movimento reduzido, nada se move.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
  const Observador = class {
    observe() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  vi.stubGlobal('IntersectionObserver', Observador);
  vi.stubGlobal('ResizeObserver', Observador);
  Element.prototype.scrollTo = () => {};
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const naPrevia = (textos: Textos, lista = EXEMPLOS) => (
  <Previa value={true}>
    <ListaDaPagina value={montarLista(lista, textos.lang, true)}>
      <Trabalhos textos={textos} />
    </ListaDaPagina>
  </Previa>
);
const naProducao = (lista: Categoria[]) => (
  <ListaDaPagina value={montarLista(lista, 'pt-BR', false)}>
    <Trabalhos textos={pt} />
  </ListaDaPagina>
);
const montar = (lista = EXEMPLOS) => act(async () => raiz.render(naPrevia(pt, lista)));

const abas = () => [...document.querySelectorAll<HTMLButtonElement>('[role="group"] button')];
const apertadas = () =>
  abas()
    .filter((aba) => aba.getAttribute('aria-pressed') === 'true')
    .map((aba) => aba.textContent);
const escolher = (nome: string) =>
  act(async () =>
    abas()
      .find((aba) => aba.textContent === nome)
      ?.click(),
  );
const escolhida = () => document.querySelector('.trabalhos-categoria[data-escolhida="true"]');
const cartao = (nome: string) =>
  [...document.querySelectorAll<HTMLElement>('.trabalho-acao')].find(
    (acao) => acao.getAttribute('aria-label') === nome,
  );
const aviso = () => document.querySelector('[aria-live]');

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(naPrevia(pt))).toEqual([
    'Trabalhos',
    'Escolha o tipo e abra o site de cada trabalho.',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(naPrevia(en))).toEqual(['Work', "Pick a type and open each project's site."]);
});

it('R-17: começa em Sistemas, com o endereço, a quantidade e os trabalhos dela', async () => {
  await montar();
  expect(apertadas()).toEqual(['Sistemas']);
  expect(escolhida()?.querySelector('.trabalhos-barra')?.textContent).toBe(
    'Trabalhos / Sistemas3 trabalhos',
  );
  expect([...(escolhida()?.querySelectorAll('h4') ?? [])].map((h4) => h4.textContent)).toEqual([
    'Oficina',
    'Pedidos',
    'Estoque',
  ]);
});

it('R-17: escolher uma categoria mostra só ela e diz que está escolhida', async () => {
  await montar();
  await escolher('Painéis');
  expect(apertadas()).toEqual(['Painéis']);
  expect(document.querySelectorAll('[data-escolhida="true"]')).toHaveLength(1);
  expect(escolhida()?.querySelector('h3')?.textContent).toBe('Painéis');
});

it('R-21: os cartões só sobem depois de uma troca, e só os da categoria nova', async () => {
  const queSobem = () =>
    [...document.querySelectorAll('[data-entra] h3')].map((titulo) => titulo.textContent);
  await montar();
  expect(queSobem()).toEqual([]);
  await escolher('Sistemas');
  expect(queSobem()).toEqual([]);
  await escolher('Sites');
  expect(queSobem()).toEqual(['Sites']);
});

it('R-17: um trabalho só é contado no singular', async () => {
  await montar();
  await escolher('Sites');
  expect(escolhida()?.querySelector('.trabalhos-contagem')?.textContent).toBe('1 trabalho');
});

it('R-17: com endereço, cada cartão é um link para o site do seu trabalho', async () => {
  await montar(COM_ENDERECO);
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a.trabalho-acao')];
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    'https://example.com/Oficina (en)',
    'https://example.com/Pedidos (en)',
    'https://example.com/Estoque (en)',
    'https://example.com/Loja (en)',
    'https://example.com/Vendas (en)',
    'https://example.com/Produção (en)',
  ]);
  // Na mesma aba, o site aberto não alcança este pelo window.opener.
  expect(links.map(({ target }) => target)).toEqual(Array(6).fill(''));
  expect(document.querySelectorAll('button.trabalho-acao')).toHaveLength(0);
});

it('R-17: sem endereço, o cartão não é um link, e o clique avisa com o nome do trabalho', async () => {
  await montar();
  expect(document.querySelectorAll('a.trabalho-acao')).toHaveLength(0);
  expect(aviso()?.textContent).toBe('');
  await act(async () => cartao('Pedidos')?.click());
  expect(aviso()?.textContent).toBe(
    'Aqui abre o site deste trabalho: Pedidos. Ele ainda vai ser criado.',
  );
});

it('R-17: o mesmo aviso, no segundo clique, é um texto novo, para ser lido de novo', async () => {
  await montar();
  await act(async () => cartao('Pedidos')?.click());
  const primeiro = aviso()?.firstElementChild;
  await act(async () => cartao('Pedidos')?.click());
  expect(aviso()?.firstElementChild?.textContent).toBe(primeiro?.textContent);
  expect(aviso()?.firstElementChild).not.toBe(primeiro);
});

it('R-17: o aviso some 2,8 segundos depois do último clique', async () => {
  vi.useFakeTimers();
  await montar();
  await act(async () => cartao('Pedidos')?.click());
  await act(async () => vi.advanceTimersByTime(2000));
  await act(async () => cartao('Pedidos')?.click());
  await act(async () => vi.advanceTimersByTime(2700));
  expect(aviso()?.className).toContain('aviso-a-vista');
  await act(async () => vi.advanceTimersByTime(200));
  expect(aviso()?.className).not.toContain('aviso-a-vista');
});

it('R-17: qualquer tela de celular entra no lugar do celular, e as outras, no do notebook', () => {
  const telas = Object.keys(TELAS) as NomeDaTela[];
  const lista: Categoria[] = [
    { id: 'sistemas', cor: 'mostarda', trabalhos: telas.map((tela) => trabalho(tela, tela)) },
  ];
  // A tela só é desenhada no build.
  vi.stubEnv('SSR', true);
  document.body.innerHTML = renderToStaticMarkup(naPrevia(pt, lista));
  const com = (seletor: string) =>
    telas.filter((_, i) => document.querySelectorAll('.trabalho')[i]?.querySelector(seletor));
  expect(com('.quadro-celular')).not.toEqual([]);
  expect(com('.trabalho-celular')).toEqual(com('.quadro-celular'));
  expect(com('.trabalho-notebook')).toEqual(com('.quadro:not(.quadro-celular)'));
});

it('R-17: todo trabalho leva o selo, nas duas línguas', async () => {
  const selos = () =>
    [...document.querySelectorAll('.trabalho')].map(
      (item) => item.querySelector('.trabalho-selo')?.textContent,
    );
  await montar();
  expect(selos()).toEqual(Array(6).fill('Projeto demonstrativo'));
  await act(async () => raiz.render(naPrevia(en)));
  expect(selos()).toEqual(Array(6).fill('Demo project'));
});

it('R-17: na produção, só aparecem os trabalhos com endereço e as categorias deles', async () => {
  const lista = COM_ENDERECO.map((categoria) => ({
    ...categoria,
    trabalhos: categoria.trabalhos.map((cada) =>
      cada.tela === 'site' ? cada : { ...cada, endereco: '' },
    ),
  }));
  await act(async () => raiz.render(naProducao(lista)));
  expect(abas().map((aba) => aba.textContent)).toEqual(['Sites']);
  expect([...document.querySelectorAll('h4')].map((h4) => h4.textContent)).toEqual(['Loja']);
  expect(aviso()).toBeNull();
});

it('R-17: na produção sem nenhum endereço, ficam só o título e o botão', async () => {
  await act(async () => raiz.render(naProducao(EXEMPLOS)));
  expect(document.querySelector('.secao')?.textContent).toBe('TrabalhosVamos começar');
});

it('R-14: a fileira de abas não é uma parada do Tab: o Firefox para no que rola', async () => {
  await montar();
  expect(document.querySelector('.trabalhos-abas')?.getAttribute('tabindex')).toBe('-1');
  expect(abas().map(({ tabIndex }) => tabIndex)).toEqual([0, 0, 0]);
});

it('R-22: a aba e o trabalho tocam o som deles, com a nota da posição, e a aba escolhida, o toque curto', async () => {
  const pedidos: string[] = [];
  const parar = ouvirPagina({
    acordar: () => {},
    conferirAba: () => {},
    tocar: (som, posicao) => pedidos.push(`${som} ${posicao ?? ''}`.trim()),
  });
  await montar();
  await escolher('Sistemas');
  await escolher('Painéis');
  await escolher('Sistemas');
  await act(async () => cartao('Pedidos')?.click());
  parar();
  expect(pedidos).toEqual(['passo', 'aba 2', 'aba 0', 'trabalho 1']);
});

it('R-22: as abas e os cartões levam a marca do som deles', async () => {
  await montar();
  expect(abas().map(({ dataset }) => dataset.som)).toEqual(Array(3).fill('aba'));
  const cartoes = [...document.querySelectorAll<HTMLElement>('.trabalho-acao')];
  expect(cartoes.map(({ dataset }) => dataset.som)).toEqual(Array(6).fill('trabalho'));
});
