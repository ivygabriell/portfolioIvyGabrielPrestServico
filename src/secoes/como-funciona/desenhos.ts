// Os traços da linha de "Como funciona", que o componente põe na página. As medidas são as do desenho do
// protótipo aprovado: o chão fica em y = 600, e cada etapa ocupa 1000 de largura.

export type Ponto = readonly [x: number, y: number];

/** Um canto arredondado: a curva que sai de um ponto, mira o canto e chega ao outro. */
function canto([x0, y0]: Ponto, [cx, cy]: Ponto, [x1, y1]: Ponto): Ponto[] {
  return Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return [a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1];
  });
}

/** A volta inteira do círculo da Entrega: sai do chão, sobe pela esquerda e desce pela direita. */
const VOLTA = Array.from({ length: 73 }, (_, i): Ponto => {
  const giro = (i / 72) * Math.PI * 2;
  return [3500 - 260 * Math.sin(giro), 340 + 260 * Math.cos(giro)];
});

/**
 * O pedaço da linha de cada etapa. Cada um começa onde o anterior acaba. São pontos, e não curvas do
 * SVG, para o desenho e a conta terem o mesmo comprimento em qualquer navegador.
 */
export const PEDACOS: readonly (readonly Ponto[])[] = [
  [
    [-1200, 600],
    [300, 600],
    [300, 480],
    ...canto([240, 480], [180, 480], [180, 420]),
    ...canto([180, 140], [180, 80], [240, 80]),
    ...canto([760, 80], [820, 80], [820, 140]),
    ...canto([820, 420], [820, 480], [760, 480]),
    [400, 480],
    [300, 600],
    [930, 600],
  ],
  [
    [930, 600],
    [1250, 600],
    [1250, 60],
    [1640, 60],
    [1750, 170],
    [1750, 600],
    [1930, 600],
  ],
  [
    [1930, 600],
    [2180, 600],
    ...canto([2180, 170], [2180, 120], [2230, 120]),
    ...canto([2770, 120], [2820, 120], [2820, 170]),
    [2820, 600],
    [2930, 600],
  ],
  [[2930, 600], ...VOLTA, [3900, 600]],
];

const desenhar = (pontos: readonly Ponto[]) =>
  `M${pontos.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L')}`;

/**
 * O desenho de cada etapa: a janela do <svg> e o d do <path>. Parado, o traco vai só de uma borda à
 * outra da janela, no chão: a linha que passasse dela, mesmo cortada, contaria como sobra da página.
 * Na rolagem, vale o inteiro, que se emenda no da etapa seguinte.
 */
export const DESENHOS = PEDACOS.map((pontos, i) => {
  const esquerda = 160 + 1000 * i;
  const naJanela: Ponto[] = [[esquerda, 600], ...pontos.slice(1, -1), [esquerda + 680, 600]];
  return {
    janela: `${esquerda} 40 680 580`,
    traco: desenhar(naJanela),
    inteiro: desenhar(pontos),
  };
});
