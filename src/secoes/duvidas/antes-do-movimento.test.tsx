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
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Na lista do celular, com movimento.
  vi.stubGlobal('matchMedia', (pergunta: string) =>
    Object.assign(new EventTarget(), { matches: pergunta.includes('width') }),
  );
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
      observe() {}
      disconnect() {}
    },
  );
  Element.prototype.animate = animar as unknown as Element['animate'];
  Element.prototype.getAnimations = () => [];
  document.body.innerHTML = '<div></div>';
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Duvidas textos={pt} />));
});
afterEach(() => vi.unstubAllGlobals());

it('R-12, R-21: o toque que vem antes do movimento já abre, e a resposta não pisca depois', async () => {
  const perguntas = document.querySelectorAll<HTMLElement>('.duvida button');
  await act(async () => perguntas[1]?.click());
  expect(perguntas[1]?.getAttribute('aria-expanded')).toBe('true');

  await act(interagir);
  // O bot já nasce na pergunta tocada, e a resposta que está à vista fica como está.
  expect(document.querySelector<HTMLElement>('.bot')?.style.getPropertyValue('--y')).not.toBe('');
  expect(document.querySelectorAll('.duvida-palavra')).toHaveLength(0);

  // Daqui em diante, a resposta sobe palavra por palavra, e a que fecha não.
  await act(async () => perguntas[2]?.click());
  expect(document.querySelectorAll('.duvida-palavra').length).toBeGreaterThan(0);
  await act(async () => perguntas[2]?.click());
  expect(document.querySelectorAll('.duvida-palavra')).toHaveLength(0);
});

it('R-12, R-21: a resposta que a busca abriu fica inteira, para o navegador marcar o que achou', async () => {
  await act(interagir);
  const fechada = document.querySelectorAll('.duvida')[3];
  await act(async () =>
    fechada?.querySelector('p')?.dispatchEvent(new Event('beforematch', { bubbles: true })),
  );
  expect(fechada?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
  expect(document.querySelectorAll('.duvida-palavra')).toHaveLength(0);
});
