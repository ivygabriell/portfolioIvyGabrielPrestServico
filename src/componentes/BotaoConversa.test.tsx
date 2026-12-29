// @vitest-environment jsdom
// O ponto único da ação principal (R-05): o link, ou a falta dele, muda na página inteira de uma vez.
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { errosDosLugares, lugaresDe } from '../../tests/tela/apoio/acoes';
import { LinkDaConversa, PEDIDO } from '../conversa';
import { Inicio } from '../paginas/Inicio';
import { NaoEncontrada } from '../paginas/NaoEncontrada';
import { en } from '../textos/en';
import { pt } from '../textos/pt';

let raiz: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => new EventTarget());
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  raiz = createRoot(document);
});
afterEach(() => act(async () => raiz.unmount()));

const abrir = (link: string | undefined, pagina: ReactNode) =>
  act(async () => raiz.render(<LinkDaConversa value={link}>{pagina}</LinkDaConversa>));

/** Os controles com o texto da ação ou o "WhatsApp" do rodapé, na ordem da página. */
const acoes = (comecar: string) =>
  [...document.querySelectorAll<HTMLElement>('a, button')].filter((controle) =>
    [comecar, 'WhatsApp'].includes(controle.textContent),
  );

const HOJE = ['menu', 'cabecalho', 'topo', 'orcamento', 'rodape'];

it.each([pt, en])('R-05: a página tem a ação em cada lugar dela, em $lang', async (textos) => {
  await abrir(undefined, <Inicio textos={textos} />);
  expect(errosDosLugares(lugaresDe(acoes(textos.comecar)), HOJE)).toEqual([]);
});

/** O que cada ação tem de diferente das outras: nada, se todas fazem o mesmo. */
const semRepetir = (valores: unknown[]) => [...new Set(valores)];

it.each([pt, en])(
  'R-05: trocar o link num ponto só muda toda a página, em $lang',
  async (textos) => {
    await abrir('https://example.com/uma', <Inicio textos={textos} />);
    const destinos = () =>
      semRepetir(acoes(textos.comecar).map((acao) => acao.getAttribute('href')));
    expect(destinos()).toEqual(['https://example.com/uma']);
    await abrir('https://example.com/outra', <Inicio textos={textos} />);
    expect(destinos()).toEqual(['https://example.com/outra']);
  },
);

it.each([pt, en])('R-05: sem o link, cada ação pede o aviso uma vez, em $lang', async (textos) => {
  await abrir(undefined, <Inicio textos={textos} />);
  const pedido = vi.fn();
  addEventListener(PEDIDO, pedido);
  const pedidos = acoes(textos.comecar).map((acao) => {
    pedido.mockClear();
    acao.click();
    return `${acao.tagName} ${pedido.mock.calls.length}`;
  });
  removeEventListener(PEDIDO, pedido);
  expect(semRepetir(pedidos)).toEqual(['BUTTON 1']);
});

it.each([undefined, 'https://example.com/'])(
  'R-22: cada "Vamos começar" tem o som dele, com o link %s',
  async (link) => {
    await abrir(link, <Inicio textos={pt} />);
    const comecar = acoes(pt.comecar).filter((acao) => acao.textContent === pt.comecar);
    expect(semRepetir(comecar.map((acao) => acao.dataset.som))).toEqual(['comeca']);
  },
);

it('R-05: com o link, o toque não pede o aviso', async () => {
  await abrir('#conversa', <Inicio textos={pt} />);
  const pedido = vi.fn();
  addEventListener(PEDIDO, pedido);
  acoes(pt.comecar).forEach((acao) => acao.click());
  removeEventListener(PEDIDO, pedido);
  expect(pedido).not.toHaveBeenCalled();
});

it('R-05: a conversa abre em outra aba, sem contar de onde a pessoa veio', async () => {
  await abrir('https://example.com/', <Inicio textos={pt} />);
  const comoAbrem = acoes(pt.comecar).map(
    (acao) => `${acao.getAttribute('target')} ${acao.getAttribute('rel')}`,
  );
  expect(semRepetir(comoAbrem)).toEqual(['_blank noopener noreferrer']);
});

it('R-05, R-16: a página não encontrada tem as duas ações do cabeçalho', async () => {
  await abrir('https://example.com/', <NaoEncontrada textos={pt} />);
  expect(acoes(pt.comecar).map((acao) => acao.getAttribute('href'))).toEqual(
    Array(2).fill('https://example.com/'),
  );
});

/** A linha logo embaixo de cada botão, por lugar. */
const linhas = () =>
  ['.cabecalho-direita', '#cabecalho-lista', '.topo', '#orcamento'].map(
    (lugar) => document.querySelector(`${lugar} .botao`)?.nextElementSibling?.textContent,
  );

it('R-05: a linha embaixo do botão muda com o lugar, em português', async () => {
  await abrir('https://example.com/', <Inicio textos={pt} />);
  expect(linhas()).toEqual([
    undefined,
    undefined,
    'Uma conversa de 30 minutos pelo WhatsApp.',
    'Pelo WhatsApp.',
  ]);
});

it('R-05: a linha embaixo do botão muda com o lugar, em inglês', async () => {
  await abrir('https://example.com/', <Inicio textos={en} />);
  expect(linhas()).toEqual([
    undefined,
    undefined,
    'A 30-minute conversation on WhatsApp.',
    'On WhatsApp.',
  ]);
});
