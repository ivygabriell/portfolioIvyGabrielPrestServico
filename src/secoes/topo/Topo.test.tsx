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
  Reflect.deleteProperty(Element.prototype, 'animate');
  vi.unstubAllGlobals();
});

function montar(textos: Textos) {
  const lugar = document.createElement('div');
  document.body.replaceChildren(lugar);
  const raiz = createRoot(lugar);
  act(() => raiz.render(topoDe(textos)));
  desmontar = () => {
    desmontar = () => {};
    act(() => raiz.unmount());
  };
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

/** Permite o movimento e põe um animate falso, que o jsdom não tem. */
function comMovimento() {
  const preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  /** O que começou e ainda não foi interrompido. */
  const correndo = new Set<Element>();
  const cancelar = vi.fn((elemento: Element) => correndo.delete(elemento));
  Element.prototype.animate = function () {
    correndo.add(this);
    return { cancel: () => cancelar(this) } as unknown as Animation;
  };
  const preferirReduzido = (matches: boolean) => {
    preferencia.matches = matches;
    preferencia.dispatchEvent(new Event('change'));
  };
  return { correndo, cancelar, preferirReduzido };
}

it('R-07: uma escolha no meio da troca interrompe a anterior e anima só a nova', () => {
  const { correndo } = comMovimento();
  montar(pt);
  escolher('Sistema');
  // Cada letra, a palavra e a pílula.
  expect(correndo.size).toBe('oaplicativo'.length + 'osistema'.length + 2);
  escolher('IA');
  expect(correndo.size).toBe('osistema'.length + 'aIA'.length + 2);
  desmontar();
  expect(correndo.size).toBe(0);
});

it('R-14: o movimento reduzido ligado no meio da troca vai direto ao fim dela', () => {
  const { correndo, preferirReduzido } = comMovimento();
  montar(pt);
  escolher('Sistema');
  preferirReduzido(false);
  expect(correndo.size).toBeGreaterThan(0);
  preferirReduzido(true);
  expect(correndo.size).toBe(0);
  expect(texto('.topo-entra')).toBe('o sistema');
});

it('R-14: depois que o topo sai, a preferência de movimento não chama mais a troca', () => {
  const { cancelar, preferirReduzido } = comMovimento();
  montar(pt);
  escolher('Sistema');
  desmontar();
  cancelar.mockClear();
  preferirReduzido(true);
  expect(cancelar).not.toHaveBeenCalled();
});
