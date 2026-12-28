// A conta da linha (R-09), só com números. Cada passagem de etapa ocupa 1000 px de rolagem, numa
// tela de 1000 px. Os pontos são os do protótipo aprovado: o chão fica em y = 600.
import { expect, it } from 'vitest';
import { linhaNaRolagem } from './linha';

const em = (rolado: number) => linhaNaRolagem({ topo: -rolado, altura: 1000, percurso: 3000 });

it('R-09: com a seção longe, embaixo da tela, nada está desenhado', () => {
  expect(em(-1120)).toEqual({
    desenhado: [0, 0, 0, 0],
    bot: { x: -1200, y: 600 },
    etapa: 0,
    figuras: 0,
    textos: 0,
    avanco: 0,
  });
});

it('R-09: com a seção entrando na tela, a linha da Conversa já vem vindo', () => {
  const { desenhado, bot, textos } = em(-1000);
  // A raiz de 0,12: ela começa depressa.
  expect(desenhado).toEqual([expect.closeTo(0.346, 3), 0, 0, 0]);
  expect(bot.x).toBeGreaterThan(-1200);
  expect(textos).toBe(1);
});

it.each([
  { rolado: 0, desenhado: [1, 0, 0, 0], x: 930, etapa: 0, passadas: 1 },
  { rolado: 1000, desenhado: [1, 1, 0, 0], x: 1930, etapa: 1, passadas: 2 },
  { rolado: 2000, desenhado: [1, 1, 1, 0], x: 2930, etapa: 2, passadas: 3 },
  { rolado: 3000, desenhado: [1, 1, 1, 1], x: 3900, etapa: 3, passadas: 4 },
])(
  'R-09: com $rolado px rolados, a etapa $etapa está pronta, com o bot no chão',
  ({ rolado, desenhado, x, etapa, passadas }) => {
    expect(em(rolado)).toEqual({
      desenhado,
      bot: { x: expect.closeTo(x), y: expect.closeTo(600) },
      etapa,
      figuras: passadas,
      textos: passadas,
      avanco: etapa,
    });
  },
);

it('R-09: no meio da passagem para o Orçamento, o bot está em cima da folha', () => {
  const { desenhado, bot, etapa, avanco } = em(500);
  expect(desenhado).toEqual([1, expect.closeTo(0.5), 0, 0]);
  // Metade de 2015,6: 320 no chão, 540 subindo e 147,8 no alto da folha.
  expect(bot).toEqual({ x: expect.closeTo(1397.8, 1), y: expect.closeTo(60) });
  expect(etapa).toBe(1);
  expect(avanco).toBeCloseTo(0.5);
});

it('R-09: na passagem para a Entrega, o bot sobe pela esquerda do círculo', () => {
  const { bot } = em(2500);
  // Metade de 2603,6: 570 no chão e 731,8 da volta de raio 260.
  expect(bot.x).toBeCloseTo(3416.6, 0);
  expect(bot.y).toBeCloseTo(93.8, 0);
});

it.each([1000, 2000])('R-09: em volta dos %s px, a etapa fica parada para a leitura', (rolado) => {
  const pronta = em(rolado);
  expect(em(rolado - 119)).toEqual(pronta);
  expect(em(rolado + 119)).toEqual(pronta);
  expect(em(rolado + 130).etapa).toBe(pronta.etapa + 1);
});

it('R-09: a passagem começa e acaba devagar', () => {
  // A um quarto e a três quartos da passagem, que vai de 120 a 880 px.
  expect(em(310).avanco).toBeCloseTo(0.15625);
  expect(em(690).avanco).toBeCloseTo(0.84375);
});

it('R-09: o texto do Orçamento acende quando a linha chega à folha', () => {
  expect(em(310).textos).toBe(1);
  expect(em(313).textos).toBe(2);
});

it('R-09: a folha do Orçamento se enche antes de a linha a fechar', () => {
  expect(em(683).figuras).toBe(1);
  expect(em(687).figuras).toBe(2);
});

it.each([
  { nome: 'Construção', texto: 1317, figura: 1680, antes: 2 },
  { nome: 'Entrega', texto: 2287, figura: 2711, antes: 3 },
])(
  'R-09: em $nome, o texto acende aos $texto px e a figura, aos $figura px',
  ({ texto, figura, antes }) => {
    expect(em(texto - 2).textos).toBe(antes);
    expect(em(texto + 2).textos).toBe(antes + 1);
    expect(em(figura - 2).figuras).toBe(antes);
    expect(em(figura + 2).figuras).toBe(antes + 1);
  },
);

it('R-09: rolando do começo ao fim, a linha só cresce, sem pular', () => {
  const totais = Array.from({ length: 4121 }, (_, i) => {
    const { desenhado } = em(i - 1120);
    return desenhado.reduce((soma, parte) => soma + parte, 0);
  });
  const passos = totais.slice(1).map((total, i) => total - (totais[i] ?? 0));
  expect(Math.min(...passos)).toBeGreaterThanOrEqual(0);
  // Fora do primeiro pixel, em que a raiz dispara.
  expect(Math.max(...passos.slice(1))).toBeLessThan(0.02);
});

it('R-09: fora dos limites, fica no começo ou no fim', () => {
  expect(em(-9000)).toEqual(em(-1120));
  expect(em(9000)).toEqual(em(3000));
});

// Uma tela de 640 px em que o percurso não é o triplo da altura.
const naTelaBaixa = (topo: number) => linhaNaRolagem({ topo, altura: 640, percurso: 2500 });

it('R-09: em outra tela, a parada do Orçamento segue o percurso', () => {
  const { desenhado, avanco } = naTelaBaixa(-800);
  expect(desenhado).toEqual([1, 1, 0, 0]);
  expect(avanco).toBe(1);
});

it('R-09: em outra tela, o meio do percurso é o meio da passagem para a Construção', () => {
  const { desenhado, bot } = naTelaBaixa(-1250);
  expect(desenhado).toEqual([1, 1, expect.closeTo(0.5), 0]);
  // No alto da tela desenhada, 70 à esquerda do centro: o chão tem 250 antes dela e 110 depois.
  expect(bot).toEqual({ x: expect.closeTo(2430), y: expect.closeTo(120) });
});

it('R-09: em outra tela, a chegada segue a altura dela', () => {
  // A seção no meio da tela: a raiz de 1,12 menos 0,5.
  expect(naTelaBaixa(320).desenhado).toEqual([expect.closeTo(0.787, 3), 0, 0, 0]);
});

it('R-09: sem percurso para rolar, a linha fica na primeira etapa', () => {
  const semPercurso = linhaNaRolagem({ topo: 0, altura: 1000, percurso: 0 });
  expect(semPercurso).toEqual(em(0));
});
