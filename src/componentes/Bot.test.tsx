// O bot parado, como ele sai no HTML do build (R-06, R-14). Na tela, tests/tela/bot.spec.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { olho } from '../movimento/contas';
import { Bot } from './Bot';

const html = renderToStaticMarkup(<Bot cor="mostarda" />);

it('R-06, R-14: o HTML já traz os dois olhos abertos, de frente', () => {
  const olhos = [...html.matchAll(/<path d="([^"]+)"/g)].map(([, desenho]) => desenho);
  const deFrente = { giro: 0, inclina: 0 };
  expect(olhos).toEqual([olho(-1, deFrente), olho(1, deFrente)]);
});

it('R-06: a cor vem de uma classe, e nada fica em linha', () => {
  expect(html).toContain('class="bot bot-mostarda"');
  expect(html).not.toContain('style=');
});

it('R-06, R-14: o leitor de tela não anuncia o bot', () => {
  expect(html).toMatch(/^<span [^>]*aria-hidden="true"/);
});
