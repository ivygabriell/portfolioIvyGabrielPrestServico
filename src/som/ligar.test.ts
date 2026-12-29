// @vitest-environment jsdom
// Quando a fita é gravada (R-22): só depois de a página carregar e ficar ociosa.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let gravacoes: number;
let ociosa: (() => void) | undefined;

beforeEach(() => {
  vi.resetModules();
  gravacoes = 0;
  ociosa = undefined;
  vi.doMock('./fita', () => ({
    gravarFita: () => {
      gravacoes += 1;
      return Promise.resolve({});
    },
  }));
  Object.defineProperty(document, 'readyState', { value: 'interactive', configurable: true });
});
afterEach(() => {
  vi.doUnmock('./fita');
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'readyState');
});

const ligar = async () => (await import('./index')).ligarSom();
/** Dá tempo de um import() que não deveria acontecer. */
const esperar = () => new Promise((pronto) => setTimeout(pronto, 50));

it('R-22: a fita espera a página carregar e ficar ociosa', async () => {
  vi.stubGlobal('requestIdleCallback', (acao: () => void) => (ociosa = acao));
  await ligar();
  expect(ociosa).toBeUndefined();
  dispatchEvent(new Event('load'));
  await esperar();
  expect(ociosa).toBeDefined();
  expect(gravacoes).toBe(0);
  ociosa?.();
  await vi.waitFor(() => expect(gravacoes).toBe(1));
});

it('R-22: sem o aviso de página ociosa, como no Safari, a fita também é gravada', async () => {
  await ligar();
  dispatchEvent(new Event('load'));
  await vi.waitFor(() => expect(gravacoes).toBe(1), { timeout: 4_000 });
});

it('R-22: na página que já carregou, a fita não espera outro carregamento', async () => {
  Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
  await ligar();
  await vi.waitFor(() => expect(gravacoes).toBe(1));
});
