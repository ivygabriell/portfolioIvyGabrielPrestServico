// @vitest-environment jsdom
// Quando a cena de Sob medida espera, começa, repete e volta ao desenho final (R-10, R-14, R-21).
// O desenho de cada estado, no navegador, está em tests/tela/sob-medida.spec.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ligarCena } from './cena';

let observadores: Map<Element, (isIntersecting: boolean) => void>;
/** O aviso que já estava a caminho: o Firefox e o WebKit o entregam depois do disconnect. */
let atrasados: Map<Element, () => void>;
let relogios: { terminar: () => void }[];
let desligar: () => void;
let medida: HTMLElement;
let cartao: HTMLElement;
let desenho: HTMLElement;
let repetir: HTMLButtonElement;

const estado = () => medida.dataset.cena;
const avisar = (alvo: Element, isIntersecting: boolean) => observadores.get(alvo)?.(isIntersecting);
/** As promessas do fim da cena resolvem uma depois da outra. */
const assentar = () => new Promise((pronto) => setTimeout(pronto));

/** Põe esta parte do cartão, de 0 a 1, na borda de baixo da tela. */
function mostrarDoCartao(parte: number) {
  cartao.getBoundingClientRect = () => new DOMRect(0, innerHeight - 100 * parte, 100, 100);
}
/** A pessoa rola: a tela mostra esta parte do cartão. */
function rolarAte(parte: number) {
  mostrarDoCartao(parte);
  window.dispatchEvent(new Event('scroll'));
}

function achar<T extends HTMLElement>(seletor: string) {
  const parte = document.querySelector<T>(seletor);
  if (!parte) throw new Error(`não há ${seletor}`);
  return parte;
}

beforeEach(() => {
  observadores = new Map();
  atrasados = new Map();
  relogios = [];
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      alvos: Element[] = [];
      aoMudar: (entradas: object[]) => void;
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe(alvo: Element) {
        this.alvos.push(alvo);
        atrasados.set(alvo, () => this.aoMudar([{ isIntersecting: true }]));
        const outro = observadores.get(alvo);
        observadores.set(alvo, (isIntersecting) => {
          outro?.(isIntersecting);
          if (this.alvos.length > 0) this.aoMudar([{ isIntersecting }]);
        });
      }
      disconnect() {
        this.alvos = [];
      }
      takeRecords() {
        return [];
      }
    },
  );
  document.body.innerHTML =
    '<div id="medida"><div id="cartao"><div id="desenho"></div></div><button id="repetir">Ver de novo</button></div>';
  medida = achar('#medida');
  cartao = achar('#cartao');
  desenho = achar('#desenho');
  repetir = achar('#repetir');
  mostrarDoCartao(1);
  // O relógio da cena é uma animação do CSS, que o jsdom não tem.
  medida.getAnimations = () => {
    if (estado() !== 'constroi') return [];
    const { promise, resolve } = Promise.withResolvers<Animation>();
    const relogio = { finished: promise, cancel: () => {} } as Animation;
    relogios.push({ terminar: () => resolve(relogio) });
    return [relogio];
  };
  // O jsdom não rola a página.
  desenho.scrollIntoView = () => {};
  desligar = ligarCena(medida, { cartao, desenho, repetir });
});
afterEach(() => {
  desligar();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('R-10: fora da tela, a planta espera vazia', () => {
  avisar(medida, false);
  expect(estado()).toBe('espera');
});

it('R-10: o que já está à vista quando o script chega fica pronto', () => {
  avisar(medida, true);
  avisar(cartao, true);
  expect(estado()).toBeUndefined();
});

it('R-10: a cena começa com 45% do cartão à vista', () => {
  avisar(medida, false);
  avisar(cartao, true);
  expect(estado()).toBe('constroi');
});

it('R-10: parar a rolagem depois do fim não traz a cena de volta', async () => {
  vi.useFakeTimers();
  avisar(medida, false);
  avisar(desenho, true);
  avisar(cartao, true);
  expect(estado()).toBe('constroi');
  relogios.at(-1)?.terminar();
  await vi.advanceTimersByTimeAsync(10);
  expect(estado()).toBeUndefined();
  rolarAte(1);
  await vi.advanceTimersByTimeAsync(1500);
  expect(estado()).toBeUndefined();
});

it('R-10: um aviso que chega depois de a cena começar não a recomeça 1 segundo depois', async () => {
  vi.useFakeTimers();
  avisar(medida, false);
  avisar(cartao, true);
  expect(estado()).toBe('constroi');
  atrasados.get(desenho)?.();
  await vi.advanceTimersByTimeAsync(1500);
  expect(relogios).toHaveLength(1);
});

it('R-10: com menos de 45% à vista, a cena espera enquanto a pessoa rola', () => {
  vi.useFakeTimers();
  mostrarDoCartao(0.2);
  avisar(medida, false);
  avisar(cartao, true);
  avisar(desenho, true);
  vi.advanceTimersByTime(900);
  rolarAte(0.3);
  vi.advanceTimersByTime(900);
  rolarAte(0.4);
  expect(estado()).toBe('espera');
  rolarAte(0.46);
  expect(estado()).toBe('constroi');
});

it('R-10: se a rolagem para com menos de 45% à vista, a cena começa depois de 1 segundo', () => {
  vi.useFakeTimers();
  mostrarDoCartao(0.2);
  avisar(medida, false);
  avisar(cartao, true);
  avisar(desenho, true);
  vi.advanceTimersByTime(999);
  expect(estado()).toBe('espera');
  vi.advanceTimersByTime(1);
  expect(estado()).toBe('constroi');
});

it('R-10: parar com o desenho fora da tela não gasta a cena', () => {
  vi.useFakeTimers();
  mostrarDoCartao(0.1);
  avisar(medida, false);
  avisar(cartao, true);
  avisar(desenho, false);
  vi.advanceTimersByTime(5000);
  expect(estado()).toBe('espera');
});

it('R-10: com a aba escondida, a cena espera a pessoa voltar', () => {
  vi.useFakeTimers();
  mostrarDoCartao(0.2);
  avisar(medida, false);
  avisar(desenho, true);
  const escondida = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(5000);
  expect(estado()).toBe('espera');
  escondida.mockRestore();
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(1000);
  expect(estado()).toBe('constroi');
});

it('R-10: no fim, vale o desenho final', async () => {
  avisar(medida, false);
  avisar(cartao, true);
  relogios.at(-1)?.terminar();
  await assentar();
  expect(estado()).toBeUndefined();
});

it('R-10: sair e voltar não toca a cena de novo', async () => {
  avisar(medida, false);
  avisar(cartao, true);
  relogios.at(-1)?.terminar();
  await assentar();
  avisar(cartao, false);
  avisar(cartao, true);
  expect(estado()).toBeUndefined();
});

it('R-10: "Ver de novo" só aparece enquanto a cena está ligada', () => {
  expect(repetir.dataset.liga).toBe('');
  desligar();
  expect(repetir.dataset.liga).toBeUndefined();
});

it('R-10: "Ver de novo" toca a cena que já acabou', () => {
  avisar(medida, true);
  repetir.click();
  expect(estado()).toBe('constroi');
});

it('R-10: "Ver de novo" no meio recomeça, e o fim da primeira não corta a segunda', async () => {
  avisar(medida, true);
  repetir.click();
  repetir.click();
  expect(relogios).toHaveLength(2);
  relogios[0]?.terminar();
  await assentar();
  expect(estado()).toBe('constroi');
  relogios[1]?.terminar();
  await assentar();
  expect(estado()).toBeUndefined();
});

it('R-14: o foco do teclado mostra o desenho na hora, sem esperar a cena', () => {
  avisar(medida, false);
  vi.spyOn(repetir, 'matches').mockReturnValue(true);
  repetir.focus();
  expect(estado()).toBeUndefined();
  avisar(cartao, true);
  expect(estado()).toBeUndefined();
});

it('R-14: imprimir no meio da cena mostra o desenho final', () => {
  avisar(medida, true);
  repetir.click();
  window.dispatchEvent(new Event('beforeprint'));
  expect(estado()).toBeUndefined();
});

it('R-10: desmontar no meio da espera deixa o desenho final', () => {
  avisar(medida, false);
  desligar();
  expect(estado()).toBeUndefined();
  avisar(cartao, true);
  expect(estado()).toBeUndefined();
});

it('R-10: desmontar no meio da cena deixa o desenho final, e o botão não responde mais', () => {
  avisar(medida, true);
  repetir.click();
  desligar();
  expect(estado()).toBeUndefined();
  repetir.click();
  expect(estado()).toBeUndefined();
});
