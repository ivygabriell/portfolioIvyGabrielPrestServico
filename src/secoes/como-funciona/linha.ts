// A linha de "Como funciona" e a conta que a prende à rolagem, sem tela. As medidas são as do
// desenho do protótipo aprovado: o chão fica em y = 600, e cada etapa ocupa 1000 de largura.
import { suaviza } from '../../movimento/contas';

type Ponto = readonly [x: number, y: number];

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
const PEDACOS: readonly (readonly Ponto[])[] = [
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

const distancia = ([x0, y0]: Ponto, [x1, y1]: Ponto) => Math.hypot(x1 - x0, y1 - y0);

const somar = (numeros: readonly number[]) => numeros.reduce((soma, numero) => soma + numero, 0);

const comprimento = (pontos: readonly Ponto[]) =>
  somar(pontos.slice(1).map((ponto, i) => distancia(pontos[i] ?? ponto, ponto)));

const TAMANHOS = PEDACOS.map(comprimento);
/** Quanto a linha já andou quando cada etapa começa. */
const COMECOS = TAMANHOS.map((_, i) => somar(TAMANHOS.slice(0, i)));

const LINHA = PEDACOS.flat();

/** O ponto a tanto do começo da linha. */
function pontoEm(andado: number) {
  let falta = andado;
  let [x, y] = LINHA[0] ?? [0, 0];
  for (const ponto of LINHA) {
    const trecho = distancia([x, y], ponto);
    if (trecho >= falta && trecho > 0) {
      const parte = falta / trecho;
      return { x: x + (ponto[0] - x) * parte, y: y + (ponto[1] - y) * parte };
    }
    falta -= trecho;
    [x, y] = ponto;
  }
  return { x, y };
}

const entre0e1 = (valor: number) => Math.min(1, Math.max(0, valor));

interface Rolagem {
  /** Do alto da tela ao alto da seção: negativo depois que ela passou. */
  topo: number;
  /** A altura da tela. */
  altura: number;
  /** Quantos pixels de rolagem levam da primeira etapa à última. */
  percurso: number;
}

/** A linha num ponto da rolagem. Só depende dela: rolar de volta desfaz o mesmo caminho. */
export function linhaNaRolagem({ topo, altura, percurso }: Rolagem) {
  // Sem percurso, o piso de 1 px evita dividir por zero.
  const rolado = 3 * entre0e1(-topo / Math.max(1, percurso));
  const pronta = Math.floor(rolado);
  // Antes e depois de cada passagem, a etapa fica parada para a leitura.
  const passagem = suaviza((rolado - pronta - 0.12) / 0.76);
  // Até a seção encostar no alto da tela, só a primeira etapa se desenha.
  const chegada = Math.sqrt(entre0e1(1.12 - Math.max(0, topo) / altura));

  const desenhado = TAMANHOS.map((_, i) => {
    if (i === 0) return chegada;
    if (i <= pronta) return 1;
    return i === pronta + 1 ? passagem : 0;
  });
  const andado = somar(desenhado.map((parte, i) => parte * (TAMANHOS[i] ?? 0)));
  return {
    /** Quanto do pedaço de cada etapa está desenhado, de 0 a 1. */
    desenhado,
    /** A ponta da linha, onde o bot pisa, nas medidas do desenho. */
    bot: pontoEm(andado),
    /** A etapa em que a ponta está, de 0 a 3: dá a cor do bot. */
    etapa: passagem > 0 ? pronta + 1 : pronta,
    /** Quantas figuras estão preenchidas. Cada uma se enche um pouco antes de a linha a fechar. */
    figuras: TAMANHOS.filter((tamanho, i) => andado > (COMECOS[i] ?? 0) + tamanho - 330).length,
    /** Quantos textos estão acesos. Cada um acende quando a linha chega perto da figura. */
    textos: COMECOS.filter((comeco, i) => andado > comeco + (i === 0 ? 0 : 320)).length,
    /** De 0, na primeira etapa, a 3, na última: move a câmera. */
    avanco: pronta + passagem,
  };
}

/** Onde fica a borda esquerda da figura e do texto de cada etapa. O CSS usa as mesmas medidas. */
const ESQUERDAS = [180, 1250, 2180, 3240];
/** Abaixo disso, a figura não se lê e o texto de uma etapa alcança o da outra. */
const MENOR_ESCALA = 0.26;
/** Numa janela mais baixa que isso, o pé do desenho ficaria fora da tela. */
const MENOR_JANELA = 520;

interface Palco {
  largura: number;
  altura: number;
  /** A altura da janela com a barra do navegador à vista: o palco pode passar um pouco dela. */
  visivel: number;
  /** A margem lateral da página. */
  lado: number;
  /** Do alto da tela ao pé do título. */
  titulo: number;
  /** A altura do maior texto de etapa. */
  textos: number;
  /** A altura da linha de quem já tem algo pronto. */
  pronto: number;
  /** O tamanho do bot. */
  bot: number;
}

/** Onde o desenho fica e de que tamanho, para nada cobrir o título, os textos nem o botão. */
export function enquadrar({ largura, altura, visivel, lado, titulo, textos, pronto, bot }: Palco) {
  const celular = largura < 900;
  // Embaixo da linha de quem já tem algo ficam os 76 px dela até o pé da tela; no celular, 152 px, que
  // levam o botão. São os "bottom" do .como-pronto no CSS. O resto, 26 e 16 px, é o vão em cima dela.
  const chaoMaisBaixo = altura - 22 - textos - pronto - (celular ? 152 + 16 : 76 + 26);
  const respiro = altura < 681 ? 74 : 92;
  const alto = Math.max(celular ? respiro : 118, titulo + 12);
  const util = largura - 2 * lado;
  const escala = Math.min(util / (celular ? 780 : 1250), (chaoMaisBaixo - alto - bot) / 540, 0.95);
  // No celular alto sobra espaço: 60% dele fica em cima do desenho.
  const folga = chaoMaisBaixo - alto - 540 * escala - bot;
  const passo = celular ? 0 : Math.max(0, util - 680 * escala) / 3;
  return {
    escala,
    /** Do alto da tela ao chão da linha. */
    chao: celular ? chaoMaisBaixo - 0.4 * folga : chaoMaisBaixo,
    /** Quanto o desenho anda para o lado, em pixels, com cada etapa pronta. */
    camera: ESQUERDAS.map((x, i) => lado + passo * i - x * escala),
    cabe: escala >= MENOR_ESCALA && visivel >= MENOR_JANELA,
  };
}

/** Onde a câmera está com esse avanço, de 0 a 3. */
export function cameraEm(camera: readonly number[], avanco: number) {
  const de = Math.floor(avanco);
  const daqui = camera[de] ?? 0;
  return daqui + ((camera[de + 1] ?? daqui) - daqui) * (avanco - de);
}
