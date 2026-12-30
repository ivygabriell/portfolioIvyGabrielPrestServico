// @vitest-environment jsdom
// O exemplo do contrato (R-21), com o React de verdade: cada ref liga, e desmontar solta tudo.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Exemplo } from './exemplo';
import { interagir } from './interagir';

let observadores: { alvo: Element; avisar: (isIntersecting: boolean) => void }[];
let raiz: Root;

beforeEach(async () => {
  observadores = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => new EventTarget());
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      aoMudar: (entradas: object[]) => void;
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe(alvo: Element) {
        const avisar = (isIntersecting: boolean) =>
          this.aoMudar([{ isIntersecting, intersectionRatio: Number(isIntersecting) }]);
        observadores.push({ alvo, avisar });
      }
      disconnect() {
        observadores = [];
      }
    },
  );
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Exemplo />));
  await act(interagir);
});
afterEach(() => vi.unstubAllGlobals());

const avisarTodos = (isIntersecting: boolean) =>
  act(async () => [...observadores].forEach(({ avisar }) => avisar(isIntersecting)));

it('R-21: o título, a lista e a cena esperam a tela, e só o título e os blocos se escondem', async () => {
  expect(observadores.map(({ alvo }) => alvo.tagName)).toEqual(['H2', 'UL', 'DIV']);
  await avisarTodos(false);
  const escondidos = [...document.querySelectorAll('[data-espera]')].map(({ tagName }) => tagName);
  expect(escondidos).toEqual(['H2', 'LI', 'LI']);
});

it('R-21: a cena parada é a final, até começar', async () => {
  const cena = document.querySelector<HTMLElement>('section > div');
  expect(cena?.dataset.comecou).toBeUndefined();
  if (cena) cena.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  await act(async () => observadores.find(({ alvo }) => alvo === cena)?.avisar(true));
  // Ela espera a página acalmar depois que o arquivo chega.
  await vi.waitFor(() => expect(cena?.dataset.comecou).toBe('true'));
});

it('R-21: desmontar solta os observadores', async () => {
  await act(async () => raiz.unmount());
  expect(observadores).toEqual([]);
});
