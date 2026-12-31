// A conta que prende a linha de "Como funciona" à rolagem, sem tela, nas medidas de desenhos.ts. Chega
// depois da abertura, com o rolar.ts.
import { suaviza } from '../../movimento/contas';
import { PEDACOS, type Ponto } from './desenhos';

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
/** Abaixo disso, a figura não se lê. */
const MENOR_ESCALA = 0.26;
/** Numa janela mais baixa que isso, o pé do desenho ficaria fora da tela. */
const MENOR_JANELA_NO_CELULAR = 520;
/** O mesmo limite em que o como-funciona.css reserva a altura da seção. */
const MENOR_JANELA_NO_COMPUTADOR = 590;

/** O menor vão, em pixels, de um texto até o da etapa seguinte ou até a borda da tela. */
const MENOR_VAO = 12;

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
  /** A largura do maior texto da última etapa. */
  ultimo: number;
  /** Do alto da tela ao alto da linha de quem já tem algo pronto. */
  pronto: number;
  /** O tamanho do bot. */
  bot: number;
}

/** Onde o desenho fica e de que tamanho, para nada cobrir o título, os textos nem o botão. */
export function enquadrar(palco: Palco) {
  const { largura, altura, visivel, lado, titulo, textos, ultimo, pronto, bot } = palco;
  const celular = largura < 900;
  // Entre os textos e a linha de quem já tem algo há um vão.
  const chaoMaisBaixo = pronto - (celular ? 16 : 26) - textos - 22;
  const respiro = altura < 681 ? 74 : 92;
  const alto = Math.max(celular ? respiro : 118, titulo + 12);
  const util = largura - 2 * lado;
  const escala = Math.min(util / (celular ? 780 : 1250), (chaoMaisBaixo - alto - bot) / 540, 0.95);
  // No celular alto sobra espaço: 60% dele fica em cima do desenho.
  const folga = chaoMaisBaixo - alto - 540 * escala - bot;
  // Numa janela baixa, a última figura fica mais estreita que o texto dela, que pode usar a margem.
  const ultimaEtapa = Math.max(680 * escala, ultimo - lado + MENOR_VAO);
  const passo = celular ? 0 : Math.max(0, util - ultimaEtapa) / 3;
  const menorJanela = celular ? MENOR_JANELA_NO_CELULAR : MENOR_JANELA_NO_COMPUTADOR;
  return {
    escala,
    /** Do alto da tela ao chão da linha. */
    chao: celular ? chaoMaisBaixo - 0.4 * folga : chaoMaisBaixo,
    /** Quanto o desenho anda para o lado, em pixels, com cada etapa pronta. */
    camera: ESQUERDAS.map((x, i) => lado + passo * i - x * escala),
    cabe: escala >= MENOR_ESCALA && visivel >= menorJanela,
  };
}

/** Se há um vão entre o maior texto de cada etapa e o da seguinte. */
export const separados = (larguras: readonly number[], escala: number) =>
  ESQUERDAS.slice(1).every(
    (seguinte, i) => (larguras[i] ?? 0) + MENOR_VAO <= (seguinte - (ESQUERDAS[i] ?? 0)) * escala,
  );

/** Onde a câmera está com esse avanço, de 0 a 3. */
export function cameraEm(camera: readonly number[], avanco: number) {
  const de = Math.floor(avanco);
  const daqui = camera[de] ?? 0;
  return daqui + ((camera[de + 1] ?? daqui) - daqui) * (avanco - de);
}
