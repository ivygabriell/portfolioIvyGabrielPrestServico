// @vitest-environment jsdom
// O aviso da ação principal sem o número (R-05), com o relógio simulado. O que aparece na tela está em
// tests/tela/conversa.spec.ts.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BotaoConversa } from '../componentes/BotaoConversa';
import { Aviso } from './Aviso';

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  document.body.innerHTML = '<div></div>';
  const raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () =>
    raiz.render(
      <>
        <BotaoConversa texto="Pedir" />
        <Aviso texto="Em breve" />
      </>,
    ),
  );
});
afterEach(() => vi.useRealTimers());

const tocar = () => act(async () => document.querySelector('button')?.click());
const passar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const regiao = () => document.querySelector('[role="status"]');
const aVista = () => regiao()?.classList.contains('aviso-a-vista');

it('R-05: antes do toque, a região do aviso já existe, vazia', () => {
  expect(regiao()?.textContent).toBe('');
});

it('R-05: o aviso some 2,8 s depois do toque', async () => {
  await tocar();
  await passar(2799);
  expect(aVista()).toBe(true);
  await passar(1);
  expect(aVista()).toBe(false);
});

it('R-05: outro toque recomeça a contagem', async () => {
  await tocar();
  await passar(2000);
  await tocar();
  await passar(2799);
  expect(aVista()).toBe(true);
  await passar(1);
  expect(aVista()).toBe(false);
});

// O leitor de tela só fala o que muda dentro da região: o mesmo texto entra num elemento novo.
it('R-05: outro toque não empilha e põe o texto de novo na mesma região', async () => {
  await tocar();
  const [antes, primeiro] = [regiao(), regiao()?.firstElementChild];
  await tocar();
  expect(regiao()).toBe(antes);
  expect(regiao()?.textContent).toBe('Em breve');
  expect(regiao()?.firstElementChild).not.toBe(primeiro);
});
