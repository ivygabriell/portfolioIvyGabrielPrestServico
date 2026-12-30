// @vitest-environment jsdom
// Sobre mim antes de o arquivo do movimento chegar (R-11, R-21). É um arquivo só dele: o movimento
// chega uma vez por página, e nos outros testes ele já chegou.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { interagir } from '../../movimento/interagir';
import { pt } from '../../textos/pt';
import { SobreMim } from './SobreMim';

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  // Tudo está à vista: sem a escolha da pessoa, a passagem começaria assim que o arquivo chegasse.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      aoMudar: (entradas: object[]) => void;
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe() {
        this.aoMudar([{ isIntersecting: true }]);
      }
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  Element.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 600, 600);
  document.body.innerHTML = '<div></div>';
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<SobreMim textos={pt} />));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const escolhida = () => document.querySelector('.sobre-etapas [aria-pressed="true"]')?.textContent;

it('R-11: a etapa escolhida antes de o movimento chegar continua escolhida', async () => {
  const construo = document.querySelectorAll<HTMLElement>('.sobre-etapas button')[2];
  await act(async () => construo?.click());
  expect(escolhida()).toBe('Construo');
  await act(interagir);
  await act(async () => vi.advanceTimersByTime(3000));
  expect(escolhida()).toBe('Construo');
});
