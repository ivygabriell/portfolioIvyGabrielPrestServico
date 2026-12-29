// @vitest-environment jsdom
// O botão do tema (R-18), sem a cor que se espalha: o jsdom não tem startViewTransition, como os
// navegadores antigos. Na tela, tests/tela/tema.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BotaoDeTema } from './BotaoDeTema';

/** O tema do aparelho, que pode mudar com a página aberta. */
class Aparelho extends EventTarget {
  matches = false;
  mudarPara(escuro: boolean) {
    this.matches = escuro;
    this.dispatchEvent(new Event('change'));
  }
}

let aparelho: Aparelho;
let raiz: Root;
beforeEach(async () => {
  aparelho = new Aparelho();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => aparelho);
  delete document.documentElement.dataset.tema;
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  // Dois, como no cabeçalho: o do celular e o do computador.
  await act(async () =>
    raiz.render(
      <>
        <BotaoDeTema nome="Tema escuro" />
        <BotaoDeTema nome="Tema escuro" />
      </>,
    ),
  );
});
afterEach(() => act(async () => raiz.unmount()));

const tocar = () => act(async () => document.querySelector('button')?.click());
const estados = () =>
  [...document.querySelectorAll('button')].map((botao) => botao.getAttribute('aria-pressed'));

it('R-18: sem escolha, o estado anunciado é o do aparelho, também quando ele muda', async () => {
  expect(estados()).toEqual(['false', 'false']);
  await act(async () => aparelho.mudarPara(true));
  expect(estados()).toEqual(['true', 'true']);
});

it('R-18: o toque troca o tema e o estado dos dois botões', async () => {
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('escuro');
  expect(estados()).toEqual(['true', 'true']);
});

it('R-18: outro toque volta ao claro', async () => {
  await tocar();
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('claro');
  expect(estados()).toEqual(['false', 'false']);
});

it('R-18: num aparelho no escuro, o primeiro toque leva ao claro', async () => {
  await act(async () => aparelho.mudarPara(true));
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('claro');
});

it('R-18: depois da escolha, o aparelho não muda mais o tema', async () => {
  await tocar();
  await act(async () => aparelho.mudarPara(true));
  await act(async () => aparelho.mudarPara(false));
  expect(estados()).toEqual(['true', 'true']);
});
