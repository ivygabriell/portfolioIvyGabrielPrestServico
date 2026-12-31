// @vitest-environment jsdom
// As dez perguntas (R-12). O desenho, o teclado e o movimento de verdade estão em
// tests/tela/duvidas.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { ouvirPagina } from '../../som/ouvinte';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Duvidas } from './Duvidas';

let raiz: Root;
let naLista: boolean;
const montar = () => act(async () => raiz.render(<Duvidas textos={pt} />));
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // O jsdom não tem os quatro. Com movimento reduzido, nada se move.
  naLista = false;
  vi.stubGlobal('matchMedia', (pergunta: string) =>
    Object.assign(new EventTarget(), { matches: pergunta.includes('width') ? naLista : true }),
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  Element.prototype.getAnimations = () => [];
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await montar();
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.unstubAllGlobals();
});

/** A mesma seção no celular ou no tablet. */
async function irParaALista() {
  await act(async () => raiz.render(null));
  naLista = true;
  await montar();
}
const botoes = () => [...document.querySelectorAll<HTMLButtonElement>('h3 button')];
const abertas = () =>
  botoes()
    .filter((botao) => botao.getAttribute('aria-expanded') === 'true')
    .map((botao) => botao.textContent);
const abrir = (pergunta: string) =>
  act(async () =>
    botoes()
      .find((botao) => botao.textContent === pergunta)
      ?.click(),
  );

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Duvidas textos={pt} />)).toEqual([
    'Dúvidas',
    'O que se pergunta antes de contratar.',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Duvidas textos={en} />)).toEqual([
    'Questions',
    'What people ask before hiring.',
  ]);
});

it('R-12: cada pergunta aponta para a resposta dela', () => {
  const pares = botoes().map((botao) => ({
    pergunta: botao.textContent,
    resposta: document.getElementById(botao.getAttribute('aria-controls') ?? '')?.textContent,
  }));
  expect(pares).toEqual(pt.duvidas.itens);
});

it('R-12: as fileiras têm quatro, três e três perguntas', () => {
  const fileiras = [...document.querySelectorAll('ul')].map(({ children }) => children.length);
  expect(fileiras).toEqual([4, 3, 3]);
});

it('R-12: começa com "Quanto custa?" aberta', () => {
  expect(abertas()).toEqual(['Quanto custa?']);
});

it('R-12: no computador, abrir uma pergunta fecha a anterior', async () => {
  await abrir('De quem fica o código?');
  expect(abertas()).toEqual(['De quem fica o código?']);
});

it('R-06: o bot fica com as cores da pergunta aberta', async () => {
  const cores = () =>
    ['.duvidas-bot', '.duvida[data-aberta]'].map((parte) =>
      [...(document.querySelector(parte)?.classList ?? [])].find((classe) =>
        /^duvida-/.test(classe),
      ),
    );
  expect(cores()).toEqual(['duvida-cobalto', 'duvida-cobalto']);
  await abrir('De quem fica o código?');
  expect(cores()).toEqual(['duvida-tinta', 'duvida-tinta']);
});

it('R-12: no computador, tocar na pergunta aberta a deixa aberta', async () => {
  await abrir('Quanto custa?');
  expect(abertas()).toEqual(['Quanto custa?']);
});

it('R-12: no computador, só a pergunta aberta avisa que não fecha, e continua recebendo o foco', async () => {
  await abrir('De quem fica o código?');
  const avisam = botoes().filter((botao) => botao.hasAttribute('aria-disabled'));
  expect(
    avisam.map((botao) => [botao.textContent, botao.getAttribute('aria-disabled'), botao.disabled]),
  ).toEqual([['De quem fica o código?', 'true', false]]);
});

it('R-12: na lista, abrir uma pergunta não fecha a anterior', async () => {
  await irParaALista();
  await abrir('De quem fica o código?');
  expect(abertas()).toEqual(['Quanto custa?', 'De quem fica o código?']);
});

it('R-12, R-14: na lista, tocar na pergunta aberta a fecha, e nenhuma avisa que não fecha', async () => {
  await irParaALista();
  await abrir('Quanto custa?');
  expect(abertas()).toEqual([]);
  expect(document.querySelectorAll('[aria-disabled]')).toHaveLength(0);
});

it('R-06: na lista, o bot fica com as cores da pergunta que fechou', async () => {
  await irParaALista();
  await abrir('De quem fica o código?');
  await abrir('De quem fica o código?');
  expect(document.querySelector('.duvidas-bot')?.className).toBe('duvidas-bot duvida-tinta');
});

/** As respostas que a busca do navegador acha fechadas, e que ela mesma abre. */
const achaveis = () =>
  [...document.querySelectorAll('.duvida')]
    .filter((bloco) => bloco.querySelector('[hidden="until-found"] p'))
    .map((bloco) => bloco.querySelector('h3')?.textContent);
/** O aviso que o navegador dá antes de mostrar o que a busca achou. */
const achar = (texto: string) =>
  act(async () =>
    [...document.querySelectorAll('.duvida p')]
      .find((resposta) => resposta.textContent === texto)
      ?.dispatchEvent(new Event('beforematch', { bubbles: true })),
  );

it('R-12: a busca do navegador alcança as respostas fechadas, e só elas', async () => {
  await abrir('De quem fica o código?');
  expect(achaveis()).toEqual(
    pt.duvidas.itens
      .map(({ pergunta }) => pergunta)
      .filter((pergunta) => pergunta !== 'De quem fica o código?'),
  );
});

it('R-12: no computador, a busca abre a resposta achada e fecha a anterior', async () => {
  await achar(pt.duvidas.itens[2].resposta);
  expect(abertas()).toEqual([pt.duvidas.itens[2].pergunta]);
});

it('R-12: na lista, a busca abre a resposta achada sem fechar as outras', async () => {
  await irParaALista();
  await achar(pt.duvidas.itens[2].resposta);
  expect(abertas()).toEqual(['Quanto custa?', pt.duvidas.itens[2].pergunta]);
});

it('R-12: no navegador sem a busca em texto fechado, nada muda', async () => {
  vi.stubGlobal('CSS', { supports: () => false });
  await irParaALista();
  expect(achaveis()).toEqual([]);
});

it('R-22: cada pergunta toca a nota dela, e a que já está aberta, o toque curto', async () => {
  const sons: string[] = [];
  const parar = ouvirPagina({
    acordar: () => {},
    conferirAba: () => {},
    tocar: (som, posicao) => sons.push(posicao === undefined ? som : `${som} ${posicao}`),
  });
  for (const { pergunta } of pt.duvidas.itens) await abrir(pergunta);
  await abrir('Quanto custa?');
  parar();
  expect(sons).toEqual([
    'passo',
    'duvida 1',
    'duvida 2',
    'duvida 3',
    'duvida 4',
    'duvida 5',
    'duvida 6',
    'duvida 7',
    'duvida 8',
    'duvida 9',
    'duvida 0',
  ]);
});

it('R-05: a seção termina com "Vamos começar"', () => {
  expect(document.querySelector('.secao > .botao')?.textContent).toBe('Vamos começar');
});
