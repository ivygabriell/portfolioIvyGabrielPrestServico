// @vitest-environment jsdom
// A escolha do serviço no topo (R-07). O jsdom não desenha: o movimento, as medidas e a cor de
// verdade estão em tests/tela/topo.spec.ts.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { Topo } from './Topo';

const topoDe = ({ topo, descricao, leitor, pedirOrcamento }: Textos) => (
  <Topo textos={topo} completa={descricao} escolha={leitor.escolha} pedir={pedirOrcamento} />
);

let desmontar = () => {};
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Sem movimento: aqui só interessa o que a escolha mostra.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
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
});
afterEach(() => {
  desmontar();
  vi.unstubAllGlobals();
});

function montar(textos: Textos) {
  const lugar = document.createElement('div');
  document.body.replaceChildren(lugar);
  const raiz = createRoot(lugar);
  act(() => raiz.render(topoDe(textos)));
  desmontar = () => act(() => raiz.unmount());
}

const texto = (seletor: string) => document.querySelector(seletor)?.textContent;
const botoes = () => [
  ...document.querySelectorAll<HTMLButtonElement>('.topo-escolha [aria-pressed]'),
];
const escolher = (nome: string) =>
  act(() =>
    botoes()
      .find((botao) => botao.textContent === nome)
      ?.click(),
  );
/** O que está à vista: a palavra, o apoio, a cor da seção, a do bot e os botões marcados. */
const estado = () => ({
  palavra: texto('.topo-entra'),
  apoio: texto('.topo-uso'),
  cor: document.querySelector('.topo')?.className,
  bot: document.querySelector('.bot')?.getAttribute('class'),
  marcados: botoes()
    .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
    .map((botao) => botao.textContent),
});

const CORES = [
  ['aplicativo', 'cobalto'],
  ['sistema', 'mostarda'],
  ['site', 'laranja'],
  ['automacao', 'verde'],
  ['ia', 'tinta'],
] as const;
const CASOS = [pt, en].flatMap((textos) =>
  CORES.map(([servico, cor]) => ({
    textos,
    cor,
    lang: textos.lang,
    ...textos.topo.servicos[servico],
  })),
);

it.each(CASOS)(
  'R-07: escolher $nome, em $lang, troca a palavra, o apoio, a cor e o bot e marca o botão',
  ({ textos, nome, palavra, uso, cor }) => {
    montar(textos);
    // Sai do primeiro, para a escolha dele também ser uma troca.
    escolher(textos.topo.servicos.sistema.nome);
    escolher(textos.topo.servicos.ia.nome);
    escolher(nome);
    expect(estado()).toEqual({
      palavra,
      apoio: uso,
      cor: `topo topo-${cor}`,
      bot: `bot bot-${cor}`,
      marcados: [nome],
    });
  },
);

it.each([pt, en])(
  'R-07, R-14: o HTML em $lang já traz o primeiro serviço completo, sem nada em linha',
  (textos) => {
    const html = renderToStaticMarkup(topoDe(textos));
    document.body.innerHTML = html;
    const { nome, palavra, uso } = textos.topo.servicos.aplicativo;
    expect(estado()).toEqual({
      palavra,
      apoio: uso,
      cor: 'topo topo-cobalto',
      bot: 'bot bot-cobalto',
      marcados: [nome],
    });
    expect(html).not.toContain('style=');
  },
);

it.each([pt, en])('R-07: a palavra da frase em $lang é a do primeiro serviço', ({ topo }) => {
  expect(topo.frase[1]).toBe(topo.servicos.aplicativo.palavra);
});

it('R-07: escolher o serviço que já está à vista não troca nada', () => {
  montar(pt);
  escolher('Aplicativo');
  expect(document.querySelector('.topo-sai')).toBeNull();
  escolher('Site');
  expect(texto('.topo-sai')).toBe('o aplicativo');
  escolher('Site');
  expect(texto('.topo-sai')).toBe('o aplicativo');
});

it('R-07: uma escolha no meio da troca interrompe a anterior e anima só a nova', () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  const correndo = new Set<Element>();
  // O jsdom não anima: guarda o que começou e ainda não foi interrompido.
  Element.prototype.animate = function () {
    correndo.add(this);
    return { cancel: () => correndo.delete(this) } as unknown as Animation;
  };
  montar(pt);
  escolher('Sistema');
  expect(correndo.size).toBe('o aplicativo'.length + 'o sistema'.length + 1);
  escolher('IA');
  expect(correndo.size).toBe('o sistema'.length + 'a IA'.length + 1);
  desmontar();
  expect(correndo.size).toBe(0);
  desmontar = () => {};
  Reflect.deleteProperty(Element.prototype, 'animate');
});
