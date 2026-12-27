// A seção como ela sai no HTML do build (R-09, R-14). Na tela, tests/tela/como-funciona.spec.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { pt } from '../../textos/pt';
import { ComoFunciona } from './ComoFunciona';

const html = renderToStaticMarkup(
  <ComoFunciona titulo={pt.secoes.como} etapas={pt.como} pedir={pt.pedirOrcamento} />,
);

it('R-09: cada etapa é um item da lista, na ordem', () => {
  const itens = [...html.matchAll(/<li.*?<\/li>/g)].map(([item]) => item);
  expect(itens.map((item) => /<h3>(.*?)<\/h3>/.exec(item)?.[1])).toEqual([
    'Conversa',
    'Orçamento',
    'Construção',
    'Entrega',
  ]);
});

it('R-09: cada desenho mostra a sua etapa', () => {
  expect([...html.matchAll(/viewBox="(.*?)"/g)].map(([, janela]) => janela)).toEqual([
    '160 40 680 580',
    '1160 40 680 580',
    '2160 40 680 580',
    '3160 40 680 580',
  ]);
});

it('R-09: a linha vai de uma borda à outra de cada desenho, pelo chão', () => {
  const linhas = [...html.matchAll(/class="como-linha" d="(.*?)"/g)].map(([, linha]) => linha);
  expect(linhas).toEqual([
    expect.stringMatching(/^M160 600L300 600L300 480L.*L400 480L300 600L840 600$/),
    'M1160 600L1250 600L1250 60L1640 60L1750 170L1750 600L1840 600',
    expect.stringMatching(/^M2160 600L2180 600L2180 170L.*L2820 600L2840 600$/),
    expect.stringMatching(/^M3160 600L3500 600L.*L3240 340L.*L3500 80L.*L3760 340L.*L3840 600$/),
  ]);
});

it('R-14: os desenhos não são anunciados, e nada fica em linha', () => {
  expect(html.match(/<svg/g)).toHaveLength(4);
  expect(html.match(/<svg [^>]*aria-hidden="true"/g)).toHaveLength(4);
  expect(html).not.toContain('style=');
});
