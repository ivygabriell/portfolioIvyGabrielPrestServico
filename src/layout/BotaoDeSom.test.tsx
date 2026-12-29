// @vitest-environment jsdom
// O botão do som (R-22). Na tela e com som de verdade, tests/tela/som.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tocador } from '../som';
import { BotaoDeSom } from './BotaoDeSom';

let raiz: Root;
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  // Dois, como no cabeçalho: o do celular e o do computador.
  await act(async () =>
    raiz.render(
      <>
        <BotaoDeSom nome="Som" />
        <BotaoDeSom nome="Som" />
      </>,
    ),
  );
});
afterEach(async () => {
  if (!tocador.ligado()) tocador.alternar();
  await act(async () => raiz.unmount());
});

const tocar = () => act(async () => document.querySelector('button')?.click());
const estados = () =>
  [...document.querySelectorAll('button')].map((botao) => botao.getAttribute('aria-pressed'));

it('R-22: o site começa com o som ligado, também no HTML pronto', () => {
  expect(estados()).toEqual(['true', 'true']);
  expect(renderToString(<BotaoDeSom nome="Som" />)).toContain('aria-pressed="true"');
});

it('R-22: o toque desliga nos dois botões, e outro liga de novo', async () => {
  await tocar();
  expect(estados()).toEqual(['false', 'false']);
  expect(tocador.ligado()).toBe(false);
  await tocar();
  expect(estados()).toEqual(['true', 'true']);
});
