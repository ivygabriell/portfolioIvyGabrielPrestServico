// @vitest-environment jsdom
// As frases de Serviços e a viagem do bot (R-08, R-06, R-14), com o relógio simulado. O jsdom não
// desenha a tela: as medidas são postas aqui. O que aparece está em tests/tela/servicos.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mirar, olho } from '../../movimento/contas';
import { pt } from '../../textos/pt';
import { Servicos } from './Servicos';

/** Cada frase fica 100 px abaixo da outra na lista. */
const ENTRE_FRASES = 100;
let raiz: Root;
let reduzido: boolean;
let topoNaTela: number;
let avisarTela: (visivel: boolean) => void;
const rolar = vi.fn();

const frases = () => [...document.querySelectorAll<HTMLButtonElement>('h3 button')];
const abertas = () => frases().map((frase) => frase.getAttribute('aria-expanded'));
const escolher = (i: number) => act(async () => frases()[i]?.click());
const passar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const bot = () => document.querySelector<HTMLElement>('.bot') ?? document.body;
const desvio = () => Number.parseFloat(bot().style.getPropertyValue('--y') || '0');
const altura = () => Number(bot().style.getPropertyValue('--altura'));

async function montar() {
  await act(async () =>
    raiz.render(<Servicos textos={pt.servicos} nomes={pt.topo.nomes} pedir="Pedir" />),
  );
  avisarTela(true);
}

beforeEach(() => {
  vi.useFakeTimers();
  reduzido = false;
  topoNaTela = 300;
  rolar.mockClear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollBy', rolar);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: reduzido }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: { isIntersecting: boolean }[]) => void) {
        avisarTela = (visivel) => aoMudar([{ isIntersecting: visivel }]);
      }
      observe() {}
      disconnect() {}
      takeRecords = () => [];
    },
  );
  const naLista = (elemento: Element) =>
    [...document.querySelectorAll('h3')].findIndex((frase) => frase === elemento) * ENTRE_FRASES;
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return naLista(this);
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, topoNaTela, 60, 60),
  );
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
});

afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('R-08: a primeira frase começa aberta', async () => {
  await montar();
  expect(abertas()).toEqual(['true', 'false', 'false', 'false', 'false']);
});

it('R-08: abrir uma frase fecha a anterior', async () => {
  await montar();
  await escolher(3);
  expect(abertas()).toEqual(['false', 'false', 'false', 'true', 'false']);
});

it('R-08: tocar na frase aberta não a fecha, não move o bot nem rola a página', async () => {
  await montar();
  topoNaTela = -30;
  await escolher(0);
  await passar(100);
  expect(abertas()).toEqual(['true', 'false', 'false', 'false', 'false']);
  expect(altura()).toBe(0);
  expect(rolar).not.toHaveBeenCalled();
});

it('R-08: a página que abre já rolada além das frases fica onde está', async () => {
  topoNaTela = -900;
  await montar();
  await passar(1000);
  expect(rolar).not.toHaveBeenCalled();
});

it('R-14: cada frase aponta para o serviço que ela abre', async () => {
  await montar();
  const nomes = frases().map((frase) => {
    const painel = document.getElementById(frase.getAttribute('aria-controls') ?? '');
    return painel?.querySelector('p')?.textContent;
  });
  expect(nomes).toEqual(pt.topo.nomes);
});

it('R-06: o bot muda para a cor do serviço aberto', async () => {
  await montar();
  expect(bot().className).toBe('bot bot-cobalto');
  await escolher(4);
  expect(bot().className).toBe('bot bot-tinta');
});

// O estilo já põe o bot na frase aberta: o --y é o que falta para ele chegar lá.
it('R-06: o bot sai da frase anterior, pula e chega à escolhida em 0,48 s', async () => {
  await montar();
  await escolher(2);
  await passar(16);
  expect(desvio()).toBeLessThan(-190);
  await passar(224);
  expect(desvio()).toBeGreaterThan(-120);
  expect(desvio()).toBeLessThan(-80);
  expect(altura()).toBeGreaterThan(60);
  await passar(260);
  expect(desvio()).toBe(0);
});

it('R-06: outra escolha no meio do caminho parte de onde o bot está', async () => {
  await montar();
  await escolher(2);
  await passar(240);
  const lugar = 2 * ENTRE_FRASES + desvio();
  await escolher(4);
  await passar(16);
  const novoLugar = 4 * ENTRE_FRASES + desvio();
  expect(Math.abs(novoLugar - lugar)).toBeLessThan(5);
});

it('R-06: parado, o bot olha para o serviço aberto', async () => {
  await montar();
  // Até o laço parar, de olhos abertos. O bot tem 60 px, e a lista, aqui, também.
  await passar(6000);
  const mira = mirar(60 * 0.62 - 30, 70 - 30);
  expect(bot().querySelector('path')?.getAttribute('d')).toBe(olho(-1, mira));
});

it('R-06: tocado, o bot dá um pulo baixo, que não chega à frase de cima', async () => {
  await montar();
  await act(async () => bot().click());
  await passar(176);
  expect(altura()).toBeGreaterThan(20);
  expect(altura()).toBeLessThan(30);
});

it('R-06: fora da página, a seção não pede mais nenhum quadro', async () => {
  await montar();
  await passar(100);
  await act(async () => raiz.render(null));
  const pedir = vi.spyOn(window, 'requestAnimationFrame');
  await passar(500);
  expect(pedir).not.toHaveBeenCalled();
});

it('R-06: a lista que sai da tela no meio do caminho deixa o bot no lugar', async () => {
  await montar();
  await escolher(2);
  await passar(100);
  avisarTela(false);
  expect(desvio()).toBe(0);
});

it('R-08: a frase que subiria para fora da tela é acompanhada', async () => {
  await montar();
  await escolher(1);
  topoNaTela = -30;
  await passar(16);
  expect(rolar).toHaveBeenCalledWith({ top: -100, behavior: 'instant' });
});

it('R-08: com a frase à vista, a página não rola', async () => {
  await montar();
  await escolher(1);
  await passar(1000);
  expect(rolar).not.toHaveBeenCalled();
});

it('R-08: depois da troca, a rolagem é só da pessoa', async () => {
  await montar();
  await escolher(1);
  await passar(600);
  topoNaTela = -30;
  await passar(1000);
  expect(rolar).not.toHaveBeenCalled();
});

it('R-14: com movimento reduzido, a escolha responde sem nenhum quadro, com a frase à vista', async () => {
  reduzido = true;
  const pedir = vi.spyOn(window, 'requestAnimationFrame');
  await montar();
  topoNaTela = -30;
  await escolher(3);
  expect(abertas()[3]).toBe('true');
  expect(desvio()).toBe(0);
  expect(rolar).toHaveBeenCalledWith({ top: -100, behavior: 'instant' });
  expect(pedir).not.toHaveBeenCalled();
});
