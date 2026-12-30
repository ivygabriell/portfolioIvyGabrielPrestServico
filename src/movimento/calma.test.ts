// @vitest-environment jsdom
// Quando uma cena que anda sozinha pode começar (R-21). O jsdom não mede nem rola: o observador, a
// rolagem e as medidas são trocados aqui. O navegador de verdade está em tests/tela/movimento.spec.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { quandoCalma } from './calma';

let avisar: (isIntersecting: boolean) => void;
/** O aviso que já estava a caminho: o Firefox e o WebKit o entregam depois do disconnect. */
let avisarAtrasado: () => void;
let observando: boolean;
let preferencia: EventTarget & { matches: boolean };
let topo: number;
let altura: number;
let comecos: number;
const comecar = () => {
  comecos += 1;
};
const cena = document.createElement('div');

beforeEach(() => {
  vi.useFakeTimers();
  observando = false;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: { isIntersecting: boolean }[]) => void) {
        avisarAtrasado = () => aoMudar([{ isIntersecting: true }]);
        avisar = (isIntersecting) => {
          if (observando) aoMudar([{ isIntersecting }]);
        };
      }
      observe() {
        observando = true;
      }
      disconnect() {
        observando = false;
      }
    },
  );
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', (consulta: string) =>
    consulta === '(prefers-reduced-motion: reduce)' ? preferencia : new EventTarget(),
  );
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('scrollY', 0);
  topo = 0;
  altura = 400;
  comecos = 0;
  cena.getBoundingClientRect = () => new DOMRect(0, topo, 300, altura);
});

afterEach(() => {
  esconderAba(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function esconderAba(escondida: boolean) {
  Object.defineProperty(document, 'hidden', { value: escondida, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}
/** A página rola esta distância de uma vez, e a cena anda junto. */
function rolar(distancia: number, ms: number) {
  vi.advanceTimersByTime(ms);
  vi.stubGlobal('scrollY', scrollY + distancia);
  topo -= distancia;
  window.dispatchEvent(new Event('scroll'));
}

it('R-21: à vista e com a página parada, a cena começa', () => {
  quandoCalma(cena, comecar);
  expect(comecos).toBe(0);
  avisar(true);
  expect(comecos).toBe(1);
});

it('R-21: fora da tela, ela espera', () => {
  quandoCalma(cena, comecar);
  avisar(false);
  vi.advanceTimersByTime(5000);
  expect(comecos).toBe(0);
});

it('R-21: ela começa uma vez só, mesmo saindo e voltando', () => {
  quandoCalma(cena, comecar);
  avisar(true);
  avisar(false);
  avisar(true);
  rolar(10, 100);
  expect(comecos).toBe(1);
});

it('R-21: um aviso que chega depois de ela começar ou de ser desligada não a começa', () => {
  quandoCalma(cena, comecar);
  avisar(true);
  avisarAtrasado();
  expect(comecos).toBe(1);
  quandoCalma(cena, comecar)();
  avisarAtrasado();
  expect(comecos).toBe(1);
});

it('R-21: com menos da metade à vista, ela espera a rolagem trazer o resto', () => {
  topo = 700;
  quandoCalma(cena, comecar);
  avisar(true);
  expect(comecos).toBe(0);
  rolar(50, 100);
  expect(comecos).toBe(0);
  rolar(60, 100);
  expect(comecos).toBe(1);
});

it('R-21: a seção escolhe quanto precisa estar à vista', () => {
  topo = 700;
  quandoCalma(cena, comecar, 0.25);
  avisar(true);
  expect(comecos).toBe(1);
});

it('R-21: a cena mais alta que a tela conta pela parte da tela que ela ocupa', () => {
  topo = 300;
  altura = 4000;
  quandoCalma(cena, comecar);
  avisar(true);
  expect(comecos).toBe(1);
});

it('R-21: com a rolagem rápida, ela espera acalmar', () => {
  topo = 900;
  quandoCalma(cena, comecar);
  rolar(700, 100);
  avisar(true);
  expect(comecos).toBe(0);
  vi.advanceTimersByTime(160);
  expect(comecos).toBe(0);
  vi.advanceTimersByTime(20);
  expect(comecos).toBe(1);
});

it('R-21: passar direto não gasta a cena: ela começa quando a pessoa volta', () => {
  topo = 900;
  quandoCalma(cena, comecar);
  rolar(700, 100);
  avisar(true);
  rolar(900, 100);
  avisar(false);
  vi.advanceTimersByTime(5000);
  expect(comecos).toBe(0);
  rolar(-900, 100);
  avisar(true);
  vi.advanceTimersByTime(200);
  expect(comecos).toBe(1);
});

it('R-21: a rolagem devagar já é calma', () => {
  topo = 900;
  quandoCalma(cena, comecar);
  avisar(true);
  rolar(100, 100);
  rolar(100, 100);
  expect(comecos).toBe(0);
  rolar(100, 100);
  expect(comecos).toBe(1);
});

it('R-21: vários avisos de rolagem no mesmo instante contam juntos', () => {
  topo = 900;
  quandoCalma(cena, comecar);
  avisar(true);
  rolar(700, 2);
  expect(comecos).toBe(0);
  rolar(0, 20);
  expect(comecos).toBe(0);
  vi.advanceTimersByTime(200);
  expect(comecos).toBe(1);
});

it('R-21: com a tela ampliada pelos dedos, a cena à vista começa', () => {
  vi.stubGlobal('innerHeight', 200);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
  topo = 300;
  quandoCalma(cena, comecar);
  avisar(true);
  expect(comecos).toBe(1);
});

it('R-21: a cena que passa a caber sem rolagem, como ao girar o celular, começa', () => {
  topo = 700;
  quandoCalma(cena, comecar);
  avisar(true);
  expect(comecos).toBe(0);
  topo = 300;
  window.dispatchEvent(new Event('resize'));
  expect(comecos).toBe(1);
});

it('R-21: o último aviso de rolagem vale, mesmo colado no anterior', () => {
  topo = 604;
  quandoCalma(cena, comecar);
  avisar(true);
  rolar(2, 100);
  expect(comecos).toBe(0);
  rolar(3, 2);
  expect(comecos).toBe(1);
});

it('R-21: com a aba escondida, ela espera a pessoa voltar', () => {
  quandoCalma(cena, comecar);
  esconderAba(true);
  avisar(true);
  expect(comecos).toBe(0);
  esconderAba(false);
  expect(comecos).toBe(1);
});

it('R-14: com movimento reduzido, ela não começa; se a preferência volta, começa', () => {
  preferencia.matches = true;
  quandoCalma(cena, comecar);
  avisar(true);
  expect(comecos).toBe(0);
  preferencia.matches = false;
  preferencia.dispatchEvent(new Event('change'));
  expect(comecos).toBe(1);
});

it('R-21: desligada, ela não começa mais, nem o que já estava marcado', () => {
  topo = 900;
  const desligar = quandoCalma(cena, comecar);
  rolar(700, 100);
  avisar(true);
  desligar();
  vi.advanceTimersByTime(5000);
  rolar(1, 100);
  esconderAba(false);
  expect(observando).toBe(false);
  expect(comecos).toBe(0);
});
