// A conta da linha (R-09), só com números. Cada passagem de etapa ocupa 1000 px de rolagem, numa
// tela de 1000 px. Os pontos são os do protótipo aprovado: o chão fica em y = 600.
import { expect, it } from 'vitest';
import { DESENHOS } from './desenhos';
import { cameraEm, enquadrar, linhaNaRolagem, separados } from './linha';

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

it('R-09: no meio da passagem para a Proposta, o bot está em cima da folha', () => {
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

it('R-09: o texto da Proposta acende quando a linha chega à folha', () => {
  expect(em(310).textos).toBe(1);
  expect(em(313).textos).toBe(2);
});

it('R-09: a folha da Proposta se enche antes de a linha a fechar', () => {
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

it('R-09: em outra tela, a parada da Proposta segue o percurso', () => {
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

it('R-09: na rolagem, os quatro pedaços se emendam no chão, da borda da tela ao fim', () => {
  const pontas = DESENHOS.map(({ inteiro }) => [
    inteiro.slice(1).split('L')[0],
    inteiro.split('L').at(-1),
  ]);
  expect(pontas).toEqual([
    ['-1200 600', '930 600'],
    ['930 600', '1930 600'],
    ['1930 600', '2930 600'],
    ['2930 600', '3900 600'],
  ]);
});

const COMPUTADOR = {
  largura: 1280,
  altura: 800,
  visivel: 800,
  lado: 40,
  titulo: 100,
  textos: 130,
  ultimo: 300,
  pronto: 696,
  bot: 56,
};
const CELULAR = {
  largura: 360,
  altura: 780,
  visivel: 780,
  lado: 20,
  titulo: 80,
  textos: 82,
  ultimo: 280,
  pronto: 584,
  bot: 42,
};

const COM_590 = { ...COMPUTADOR, visivel: 590 };

it('R-09: no computador, o chão fica logo acima dos textos e da linha de quem já tem algo', () => {
  const { chao, escala } = enquadrar(COMPUTADOR);
  // Os 696 px do alto da linha menos o vão (26) e os textos (22 + 130).
  expect(chao).toBe(518);
  // A figura mais alta e o bot em cima dela cabem até os 118 px do título.
  expect(chao - 540 * escala - 56).toBeCloseTo(118);
});

it('R-09: no computador, a câmera leva cada etapa mais para a direita', () => {
  const { camera, escala } = enquadrar(COMPUTADOR);
  const esquerdas = [180, 1250, 2180, 3240].map((x, i) => (camera[i] ?? 0) + x * escala);
  const sobra = 1200 - 680 * escala;
  expect(esquerdas).toEqual([
    expect.closeTo(40),
    expect.closeTo(40 + sobra / 3),
    expect.closeTo(40 + (2 * sobra) / 3),
    expect.closeTo(40 + sobra),
  ]);
});

it('R-09: o último texto mais largo que a figura para a 12 px da borda da tela', () => {
  const { camera, escala } = enquadrar({ ...COMPUTADOR, ultimo: 600 });
  const esquerda = (camera[3] ?? 0) + 3240 * escala;
  expect(esquerda + 600).toBeCloseTo(1280 - 12);
  // A primeira etapa continua na margem.
  expect((camera[0] ?? 0) + 180 * escala).toBeCloseTo(40);
});

it('R-09: no celular, toda etapa para na margem, e a figura cabe na largura', () => {
  const { camera, escala } = enquadrar(CELULAR);
  expect(escala).toBeCloseTo(320 / 780);
  const esquerdas = [180, 1250, 2180, 3240].map((x, i) => (camera[i] ?? 0) + x * escala);
  expect(esquerdas).toEqual(Array(4).fill(expect.closeTo(20)));
});

it('R-09: no celular alto, a sobra fica dividida, e o texto não encosta na linha de baixo', () => {
  const { chao } = enquadrar(CELULAR);
  expect(chao).toBeLessThan(584 - 16 - 22 - 82);
  expect(chao).toBeGreaterThan(80 + 12 + 42 + 540 * (320 / 780));
});

it('R-09: a linha de quem já tem algo mais para baixo deixa o lugar para o desenho', () => {
  const antes = enquadrar(COMPUTADOR);
  const depois = enquadrar({ ...COMPUTADOR, pronto: COMPUTADOR.pronto + 27 });
  expect(depois.chao - antes.chao).toBeCloseTo(27);
  expect(depois.escala - antes.escala).toBeCloseTo(27 / 540);
});

it('R-14: um título mais alto empurra o desenho para baixo', () => {
  const { chao, escala } = enquadrar({ ...COMPUTADOR, titulo: 180 });
  expect(chao - 540 * escala - 56).toBeCloseTo(192);
});

it.each([
  { nome: 'na tela comum', medidas: COMPUTADOR, cabe: true },
  { nome: 'no celular', medidas: CELULAR, cabe: true },
  {
    nome: 'na tela baixa demais',
    medidas: { ...COMPUTADOR, altura: 580, visivel: 400 },
    cabe: false,
  },
  { nome: 'no computador, com 590 px à vista', medidas: COM_590, cabe: true },
  { nome: 'no computador, com 589 px à vista', medidas: { ...COM_590, visivel: 589 }, cabe: false },
  { nome: 'no celular, com 520 px à vista', medidas: { ...CELULAR, visivel: 520 }, cabe: true },
  { nome: 'no celular, com 519 px à vista', medidas: { ...CELULAR, visivel: 519 }, cabe: false },
  // A escala é (474 - textos) / 540: 0,2611 e 0,2593, dos dois lados de 0,26.
  { nome: 'na menor escala', medidas: { ...COMPUTADOR, textos: 333 }, cabe: true },
  { nome: 'logo abaixo da menor escala', medidas: { ...COMPUTADOR, textos: 334 }, cabe: false },
  { nome: 'com o texto grande demais', medidas: { ...CELULAR, textos: 330 }, cabe: false },
])('R-14: $nome, o desenho que rola cabe: $cabe', ({ medidas, cabe }) => {
  expect(enquadrar(medidas).cabe).toBe(cabe);
});

// A 0,5, as etapas ficam a 535, 465 e 530 px uma da outra.
it.each([
  { nome: 'com 12 px até a etapa seguinte', larguras: [523, 453, 518, 400], cabem: true },
  { nome: 'com a primeira a 11 px da segunda', larguras: [524, 453, 518, 400], cabem: false },
  { nome: 'com a segunda a 11 px da terceira', larguras: [523, 454, 518, 400], cabem: false },
  { nome: 'com a terceira a 11 px da última', larguras: [523, 453, 519, 400], cabem: false },
  { nome: 'com a última larga, sem vizinha', larguras: [523, 453, 518, 900], cabem: true },
])('R-09: $nome, os textos ficam separados: $cabem', ({ larguras, cabem }) => {
  expect(separados(larguras, 0.5)).toBe(cabem);
});

it('R-09: entre duas etapas, a câmera anda junto com a linha', () => {
  const camera = [0, -100, -300, -600];
  expect([0, 0.5, 1, 2.25, 3].map((avanco) => cameraEm(camera, avanco))).toEqual([
    0, -50, -100, -375, -600,
  ]);
});
