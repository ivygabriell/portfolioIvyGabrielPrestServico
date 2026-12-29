// @vitest-environment jsdom
// Quando a cena de Sob medida espera, começa, repete e volta ao desenho final (R-10, R-14, R-21).
// O desenho de cada estado, no navegador, está em tests/tela/sob-medida.spec.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ligarCena } from './cena';

let observadores: Map<Element, (isIntersecting: boolean) => void>;
let relogios: { terminar: () => void }[];
let desligar: () => void;
let medida: HTMLElement;
let desenho: HTMLElement;
let repetir: HTMLButtonElement;

const estado = () => medida.dataset.cena;
const avisar = (alvo: Element, isIntersecting: boolean) => observadores.get(alvo)?.(isIntersecting);
/** As promessas do fim da cena resolvem uma depois da outra. */
const assentar = () => new Promise((pronto) => setTimeout(pronto));

function achar<T extends HTMLElement>(seletor: string) {
  const parte = document.querySelector<T>(seletor);
  if (!parte) throw new Error(`não há ${seletor}`);
  return parte;
}

beforeEach(() => {
  observadores = new Map();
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
    '<div id="medida"><div id="desenho"></div><button id="repetir">Ver de novo</button></div>';
  medida = achar('#medida');
  desenho = achar('#desenho');
  repetir = achar('#repetir');
  desenho.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  // O relógio da cena é uma animação do CSS, que o jsdom não tem.
  medida.getAnimations = () => {
    if (estado() !== 'constroi') return [];
    const { promise, resolve } = Promise.withResolvers<Animation>();
    const relogio = { finished: promise, cancel: () => {} } as Animation;
    relogios.push({ terminar: () => resolve(relogio) });
    return [relogio];
  };
  desligar = ligarCena(medida, { desenho, repetir });
});
afterEach(() => {
  desligar();
  vi.unstubAllGlobals();
});

it('R-10: fora da tela, a planta espera vazia', () => {
  avisar(medida, false);
  expect(estado()).toBe('espera');
});

it('R-10: o que já está à vista quando o script chega fica pronto', () => {
  avisar(medida, true);
  avisar(desenho, true);
  expect(estado()).toBeUndefined();
});

it('R-10: a cena começa quando o desenho aparece', () => {
  avisar(medida, false);
  avisar(desenho, true);
  expect(estado()).toBe('constroi');
});

it('R-10: no fim, vale o desenho final', async () => {
  avisar(medida, false);
  avisar(desenho, true);
  relogios.at(-1)?.terminar();
  await assentar();
  expect(estado()).toBeUndefined();
});

it('R-10: sair e voltar não toca a cena de novo', async () => {
  avisar(medida, false);
  avisar(desenho, true);
  relogios.at(-1)?.terminar();
  await assentar();
  avisar(desenho, false);
  avisar(desenho, true);
  expect(estado()).toBeUndefined();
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
  avisar(desenho, true);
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
  avisar(desenho, true);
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
