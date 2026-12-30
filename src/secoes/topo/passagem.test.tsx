// @vitest-environment jsdom
// A passagem automática do topo (R-07, R-14), com o relógio simulado. O navegador de verdade está em
// tests/tela/topo.spec.ts.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { pt } from '../../textos/pt';
import { Topo } from './Topo';

const COMECO = 'A tecnologia certa';
let observadores: { de: object; alvo: Element; avisar: (isIntersecting: boolean) => void }[];
let preferencia: EventTarget & { matches: boolean };
let desmontar: () => void;
/** Onde a seção está: 0 é à vista, e -2000 é acima da tela. */
let alto: number;

beforeEach(() => {
  vi.useFakeTimers();
  // No jsdom, as telas esperariam para sempre: src/aparelhos/LEIA.md.
  vi.stubEnv('SSR', true);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  observadores = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      aoMudar: (entradas: object[]) => void;
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe(alvo: Element) {
        const avisar = (isIntersecting: boolean) => this.aoMudar([{ isIntersecting }]);
        observadores.push({ de: this, alvo, avisar });
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        observadores = observadores.filter(({ de }) => de !== this);
      }
    },
  );
  Element.prototype.animate = () => ({ cancel() {} }) as unknown as Animation;
  alto = 0;
  desmontar = () => {};
  montar({ reduzido: false });
});
function montar({ reduzido }: { reduzido: boolean }) {
  desmontar();
  preferencia.matches = reduzido;
  document.body.innerHTML = '<div></div>';
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  act(() => raiz.render(<Topo textos={pt} />));
  desmontar = () => {
    desmontar = () => {};
    act(() => raiz.unmount());
  };
  const secao = document.querySelector('.topo') ?? document.body;
  secao.getBoundingClientRect = () => new DOMRect(0, alto, 1000, 700);
}
afterEach(() => {
  desmontar();
  delete document.documentElement.dataset.abertura;
  esconderAba(false);
  Reflect.deleteProperty(Element.prototype, 'animate');
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** A pessoa liga ou desliga o movimento reduzido no aparelho. */
const reduzir = (matches: boolean) =>
  act(() => {
    preferencia.matches = matches;
    preferencia.dispatchEvent(new Event('change'));
  });
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const palavra = () => document.querySelector('.topo-entra')?.textContent;
const botao = (nome: string) =>
  [...document.querySelectorAll<HTMLElement>('.topo-escolha button')].find(
    ({ textContent }) => textContent === nome,
  );
function esconderAba(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
}

it('R-07: passa uma vez pelos cinco, um a cada 3,4 s, e volta à frase do começo', () => {
  expect(palavra()).toBe(COMECO);
  passar(3399);
  expect(palavra()).toBe(COMECO);
  const vistas = [1, 3400, 3400, 3400, 3400, 3400].map((ms) => {
    passar(ms);
    return palavra();
  });
  expect(vistas).toEqual([
    'A IA certa',
    'A automação certa',
    'O sistema certo',
    'O atendimento certo',
    'O site certo',
    COMECO,
  ]);
});

it('R-07: depois de voltar ao começo, não recomeça', () => {
  // Um passo de cada vez, para o React mostrar cada um.
  for (let passo = 0; passo < 6; passo++) passar(3400);
  expect(palavra()).toBe(COMECO);
  reduzir(false);
  for (let passo = 0; passo < 6; passo++) {
    passar(3400);
    expect(palavra()).toBe(COMECO);
  }
});

it('R-15: depois de voltar ao começo, nenhum relógio continua', () => {
  passar(3400 * 6);
  expect(vi.getTimerCount()).toBe(0);
});

function abrirComAbertura() {
  document.documentElement.dataset.abertura = '';
  montar({ reduzido: false });
}
const sairDaAbertura = () =>
  act(() => {
    delete document.documentElement.dataset.abertura;
    dispatchEvent(new Event('fim-da-abertura'));
  });

it('R-19: a passagem só começa a contar depois que a abertura sai', () => {
  abrirComAbertura();
  passar(10_000);
  expect(palavra()).toBe(COMECO);
  sairDaAbertura();
  passar(3399);
  expect(palavra()).toBe(COMECO);
  passar(1);
  expect(palavra()).not.toBe(COMECO);
});

it('R-07, R-19: escolher um serviço antes de a abertura sair não deixa a passagem começar', () => {
  abrirComAbertura();
  act(() => botao('Sistema')?.click());
  const escolhida = palavra();
  sairDaAbertura();
  passar(20_000);
  expect(palavra()).toBe(escolhida);
});

it('R-14: com movimento reduzido ela não anda, e começa quando a pessoa o desliga', () => {
  montar({ reduzido: true });
  passar(20_000);
  expect(palavra()).toBe(COMECO);
  reduzir(false);
  passar(3399);
  expect(palavra()).toBe(COMECO);
  passar(1);
  expect(palavra()).toBe('A IA certa');
});

it('R-07: com movimento reduzido, escolher um serviço não deixa a passagem começar depois', () => {
  montar({ reduzido: true });
  act(() => botao('Sistema')?.click());
  reduzir(false);
  passar(20_000);
  expect(palavra()).toBe('O sistema certo');
});

it('R-07: escolher um serviço para a passagem nele', () => {
  passar(3400);
  act(() => botao('Site')?.click());
  passar(20_000);
  expect(palavra()).toBe('O site certo');
});

it.each(['h1', '.topo-disco', '.topo-apoio'])(
  'R-07: um toque em %s para a passagem na frase que está na tela',
  (parte) => {
    passar(6800);
    act(() => document.querySelector<HTMLElement>(parte)?.click());
    passar(20_000);
    expect(palavra()).toBe('A automação certa');
  },
);

it('R-07: um toque antes da primeira troca deixa a frase do começo', () => {
  act(() => document.querySelector<HTMLElement>('h1')?.click());
  passar(20_000);
  expect(palavra()).toBe(COMECO);
});

it('R-07: rolar a página com o dedo no topo não para a passagem', () => {
  const titulo = document.querySelector('h1');
  // O navegador não manda o clique de um dedo que rolou.
  for (const nome of ['pointerdown', 'touchstart', 'touchmove', 'pointercancel', 'touchend'])
    act(() => titulo?.dispatchEvent(new Event(nome, { bubbles: true })));
  passar(3400);
  expect(palavra()).toBe('A IA certa');
});

it('R-07: tocar no serviço que está passando também para', () => {
  passar(6800);
  act(() => botao('Automação')?.click());
  passar(20_000);
  expect(palavra()).toBe('A automação certa');
});

it('R-07: escolher antes da primeira troca não deixa a passagem começar', () => {
  act(() => botao('Sistema')?.click());
  passar(20_000);
  expect(palavra()).toBe('O sistema certo');
});

it('R-07: com a aba escondida, a passagem espera a pessoa voltar', () => {
  esconderAba(true);
  passar(10_200);
  expect(palavra()).toBe(COMECO);
  esconderAba(false);
  passar(3400);
  expect(palavra()).toBe('A IA certa');
});

it('R-07: com o topo fora da tela, a passagem espera a pessoa voltar', () => {
  alto = -2000;
  passar(10_200);
  expect(palavra()).toBe(COMECO);
  alto = 0;
  passar(3400);
  expect(palavra()).toBe('A IA certa');
});

it('R-14: o movimento reduzido ligado no meio da passagem volta à frase do começo e para', () => {
  passar(6800);
  reduzir(true);
  expect(palavra()).toBe(COMECO);
  reduzir(false);
  passar(3400);
  expect(palavra()).toBe(COMECO);
});

it('R-14: desligar o movimento reduzido no meio da passagem não a encerra', () => {
  passar(6800);
  reduzir(false);
  expect(palavra()).toBe('A automação certa');
  passar(3400);
  expect(palavra()).toBe('O sistema certo');
});

it('R-14: o movimento reduzido ligado depois de uma escolha não a desfaz', () => {
  passar(3400);
  act(() => botao('Site')?.click());
  reduzir(true);
  expect(palavra()).toBe('O site certo');
});

it('desmontar para a passagem e o bot', () => {
  passar(3400);
  expect(observadores).not.toEqual([]);
  desmontar();
  expect(vi.getTimerCount()).toBe(0);
  expect(observadores).toEqual([]);
});
