// @vitest-environment jsdom
// Dúvidas antes de o arquivo do movimento chegar (R-12, R-21). É um arquivo só dele: o movimento chega
// uma vez por página, e nos outros testes ele já chegou.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { interagir } from '../../movimento/interagir';
import { pt } from '../../textos/pt';
import { Duvidas } from './Duvidas';

const animar = vi.fn(() => ({ finished: new Promise(() => {}), cancel() {} }));
let mudarTamanho: () => void;
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('innerWidth', 360);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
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
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(aoMudar: () => void) {
        mudarTamanho = aoMudar;
      }
      observe() {}
      disconnect() {}
    },
  );
  Element.prototype.animate = animar as unknown as Element['animate'];
  Element.prototype.getAnimations = () => [{} as Animation];
  document.body.innerHTML = '<div></div>';
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Duvidas textos={pt} />));
});
afterEach(() => vi.unstubAllGlobals());

it('R-12, R-21: o toque que vem antes do movimento já segura a página, e a resposta não pisca depois', async () => {
  const rolar = vi.fn();
  vi.stubGlobal('scrollBy', rolar);
  const segunda = document.querySelectorAll<HTMLElement>('.duvida')[1];
  await act(async () => segunda?.querySelector('button')?.click());
  Object.defineProperty(segunda, 'offsetTop', { value: -150 });
  mudarTamanho();
  expect(rolar.mock.calls).toEqual([[{ top: -150, behavior: 'instant' }]]);

  await act(interagir);
  // O bot já nasce na pergunta aberta, e a resposta que está à vista fica como está.
  expect(document.querySelector<HTMLElement>('.bot')?.style.getPropertyValue('--y')).not.toBe('');
  expect(document.querySelectorAll('.duvida-palavra')).toHaveLength(0);

  // Daqui em diante, a resposta sobe palavra por palavra, como sempre.
  await act(async () => document.querySelectorAll<HTMLElement>('.duvida button')[2]?.click());
  expect(document.querySelectorAll('.duvida-palavra').length).toBeGreaterThan(0);
});
