// @vitest-environment jsdom
// O link da conversa (R-05). O número é falso: o DDD 00 não existe.
import { expect, it } from 'vitest';
import { lerLink, linkDaConversa } from './conversa';

const NUMERO = '5500900000000';

it('R-05: o link abre a conversa com o número, com a mensagem pronta', () => {
  expect(linkDaConversa(NUMERO, 'Olá, Ivy!')).toBe(
    ['https://wa.me', `${NUMERO}?text=Ol%C3%A1%2C%20Ivy%21`].join('/'),
  );
});

it.each([
  ['com o que separa as partes de um endereço', 'a&text=b#c?d=e/../f'],
  ['com porcentagem e sinal de mais', '100% + 1 %20 %2B'],
  ['com aspas e marcas de HTML', `"><script>alert('x')</script>`],
  ['com quebra de linha, acento e emoji', 'Olá!\nTudo bem? 👋🏽'],
  ['com cara de outro endereço', '//example.com/@javascript:alert(1)'],
])('R-05: uma mensagem %s chega inteira e não muda o destino', (_, mensagem) => {
  const { origin, pathname, hash, searchParams } = new URL(linkDaConversa(NUMERO, mensagem));
  expect({ origin, pathname, hash, partes: [...searchParams] }).toEqual({
    origin: 'https://wa.me',
    pathname: `/${NUMERO}`,
    hash: '',
    partes: [['text', mensagem]],
  });
});

it('R-05: outro link do WhatsApp na página não vira a ação principal', () => {
  document.body.innerHTML = '<a href="https://wa.me/?text=outro">Outro</a>';
  expect(lerLink(document)).toBeUndefined();
  document.body.insertAdjacentHTML('beforeend', '<a href="#nossa" data-conversa="">Vamos</a>');
  expect(lerLink(document)).toBe('#nossa');
});
