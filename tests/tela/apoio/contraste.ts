// O contraste dos textos que o axe não decide (R-14). Sobre degradê, desenho, foto ou outro elemento,
// ele os devolve como incompletos. Aqui a conta sai da imagem: duas capturas da página, uma com essas
// letras transparentes e outra com elas pintadas. O que muda são os pontos das letras, e a primeira
// mostra o que está atrás de cada um.
//
// No WebKit, a captura do Playwright viola a CSP do site, como conta o tela.ts: quem chama escolhe onde.
// https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
import type { Page } from '@playwright/test';
import sharp from 'sharp';
import { acusar } from './contraste-das-telas';

/** Vermelho, verde e azul, de 0 a 255. */
type Cor = [number, number, number];
interface Caixa {
  x: number;
  y: number;
  largura: number;
  altura: number;
}
interface Texto {
  /** O elemento e o começo do texto. Na bancada dos aparelhos, com o nome da tela na frente. */
  nome: string;
  cor: Cor;
  /** O da cor e o de cada elemento em volta, multiplicados. */
  alfa: number;
  minimo: number;
  /** Uma para cada linha, na página inteira. */
  caixas: Caixa[];
}

/** Marca cada elemento medido, para as duas capturas o acharem de novo. */
const MARCA = 'data-contraste';
/** Dois textos que se cruzam recebem cores diferentes: assim, cada ponto tem um dono. */
const TINTAS: Cor[] = [
  [255, 0, 255],
  [0, 255, 0],
  [0, 255, 255],
  [255, 0, 0],
  [255, 255, 0],
  [0, 0, 255],
];
/** Quanto a letra precisa cobrir do ponto. Numa letra miúda, nenhum fica coberto por inteiro. */
const COBERTURA = 0.3;
/** A parte das letras de cada linha que pode cruzar um traço fino do fundo, como a grade de Sob medida. */
const SOBRE_TRACO = 0.05;

interface Alvos {
  /** O que o axe não decidiu. Um deles sem texto próprio, como um campo, não dá para medir. */
  semDecisao: string[];
  /** O que o axe pula sem dizer. Destes, só o que tem texto próprio. */
  pulados?: string[];
}

/**
 * Marca cada elemento e lê a cor, o tamanho e o lugar do texto dele. Ficam de fora:
 * - os desenhos das páginas, os .aparelho, que têm aria-hidden. A bancada mede as telas, nas duas
 *   línguas. As figuras de Como funciona e os objetos de Sobre mim ninguém mede: vale para eles a
 *   decisão do contraste-das-telas.ts. O mais fraco são os números de linha do código, com 3,79:1;
 * - o texto que o menu aberto cobre, porque os testes com ele fechado o medem;
 * - o que uma caixa corta por inteiro, como as etapas de Como funciona fora da câmera e as abas de
 *   Trabalhos que esperam a rolagem. Os tamanhos maiores e o clique em cada aba o trazem à vista. O
 *   axe só descarta o que sai pela esquerda ou por cima.
 */
const lerTextos = (page: Page, { semDecisao, pulados = [] }: Alvos): Promise<Texto[]> =>
  page.evaluate(
    ({ semDecisao, pulados, marca }) => {
      const pintura = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      });
      if (!pintura) throw new Error('sem canvas');
      /** O navegador escreve a cor de mais de um jeito; pintada, ela vira sempre quatro números. */
      const separar = (cor: string) => {
        pintura.clearRect(0, 0, 1, 1);
        pintura.fillStyle = cor;
        pintura.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 0] = pintura.getImageData(0, 0, 1, 1).data;
        return { cor: [r, g, b] as [number, number, number], alfa: a / 255 };
      };
      const telas = document.querySelector('main')?.dataset.telas?.split(' ') ?? [];
      const lugares = [...document.querySelectorAll('.bancada-tela')];
      const menu = document.querySelector(':popover-open');
      const cruza = (linha: DOMRect, parte: Element) => {
        const { left, right, top, bottom } = parte.getBoundingClientRect();
        return linha.left < right && linha.right > left && linha.top < bottom && linha.bottom > top;
      };
      /** As caixas em volta que cortam o que passa delas. */
      const cortesDe = (elemento: Element) => {
        const cortes: Element[] = [];
        for (let caixa = elemento.parentElement; caixa; caixa = caixa.parentElement)
          if (getComputedStyle(caixa).overflow !== 'visible') cortes.push(caixa);
        return cortes;
      };
      const achar = (seletores: string[]) =>
        seletores.flatMap((seletor) => [...document.querySelectorAll(seletor)]);
      const textosDe = (elemento: Element) =>
        [...elemento.childNodes].filter((no) => no instanceof Text && no.data.trim());
      const achados = [
        ...achar(semDecisao),
        ...achar(pulados).filter((elemento) => textosDe(elemento).length > 0),
      ];
      let marcados = 0;
      return [...new Set(achados)].flatMap((elemento) => {
        const lugar = elemento.closest('.bancada-tela');
        if (elemento.closest('.aparelho') && !lugar) return [];
        const cortes = cortesDe(elemento);
        const textos = textosDe(elemento);
        const linhas = textos.flatMap((no) => {
          const trecho = document.createRange();
          trecho.selectNodeContents(no);
          return [...trecho.getClientRects()].filter((linha) =>
            cortes.every((caixa) => cruza(linha, caixa)),
          );
        });
        if (textos.length > 0 && linhas.length === 0) return [];
        if (menu && !menu.contains(elemento) && linhas.some((linha) => cruza(linha, menu)))
          return [];
        const estilo = getComputedStyle(elemento);
        const { cor, alfa } = separar(estilo.webkitTextFillColor);
        let total = alfa;
        for (let parte: Element | null = elemento; parte; parte = parte.parentElement)
          total *= Number(getComputedStyle(parte).opacity);
        const tamanho = parseFloat(estilo.fontSize);
        const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(estilo.fontWeight) >= 700);
        const tela = lugar ? `${telas[lugares.indexOf(lugar)]}: ` : '';
        const nome = tela + [elemento.localName, ...elemento.classList].join('.');
        elemento.setAttribute(marca, String(marcados++));
        return [
          {
            nome: `${nome} "${(elemento.textContent ?? '').trim().slice(0, 40)}"`,
            cor,
            alfa: total,
            minimo: grande ? 3 : 4.5,
            caixas: linhas.map(({ x, y, width, height }) => ({
              x: x + scrollX,
              y: y + scrollY,
              largura: width,
              altura: height,
            })),
          },
        ];
      });
    },
    { semDecisao, pulados, marca: MARCA },
  );

/**
 * Pinta cada texto marcado com a tinta dele, ou o deixa transparente. A tela de aparelho longe da
 * janela não é desenhada, e a captura a veria vazia: aqui ela é.
 */
const pintar = (page: Page, tintas: string[]) =>
  page.evaluate(
    ({ tintas, marca }) => {
      for (const elemento of document.querySelectorAll<HTMLElement>(`[${marca}]`)) {
        const tinta = tintas[Number(elemento.getAttribute(marca))] ?? 'transparent';
        elemento.style.setProperty('-webkit-text-fill-color', tinta, 'important');
        const aparelho = elemento.closest<HTMLElement>('.tela');
        aparelho?.style.setProperty('content-visibility', 'visible');
      }
    },
    { tintas, marca: MARCA },
  );

/** Tira tudo o que o pintar e o lerTextos puseram. */
const limpar = (page: Page) =>
  page.evaluate((marca) => {
    for (const elemento of document.querySelectorAll<HTMLElement>(`[${marca}]`)) {
      elemento.removeAttribute(marca);
      for (const [parte, propriedade] of [
        [elemento, '-webkit-text-fill-color'],
        [elemento.closest<HTMLElement>('.tela'), 'content-visibility'],
      ] as const) {
        parte?.style.removeProperty(propriedade);
        if (parte?.getAttribute('style') === '') parte.removeAttribute('style');
      }
    }
  }, MARCA);

const cruzam = (uma: Caixa, outra: Caixa) =>
  uma.x < outra.x + outra.largura &&
  outra.x < uma.x + uma.largura &&
  uma.y < outra.y + outra.altura &&
  outra.y < uma.y + uma.altura;

/** Uma tinta para cada texto, diferente da dos anteriores que ele cruza. */
function escolherTintas(textos: Texto[]): Cor[] {
  const tintas: Cor[] = [];
  textos.forEach(({ caixas }, i) => {
    const usadas = tintas.filter((_, j) =>
      textos[j]?.caixas.some((outra) => caixas.some((caixa) => cruzam(caixa, outra))),
    );
    tintas.push(TINTAS.find((tinta) => !usadas.includes(tinta)) ?? TINTAS[i % 6] ?? [255, 0, 255]);
  });
  return tintas;
}

async function capturar(page: Page) {
  const imagem = await page.screenshot({
    fullPage: true,
    // Sem mexer na página: o padrão esconderia o cursor pelo estilo de cada campo.
    caret: 'initial',
    scale: 'css',
  });
  const { data, info } = await sharp(imagem)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { largura: info.width, altura: info.height, pontos: data };
}
type Imagem = Awaited<ReturnType<typeof capturar>>;

function luz(cor: Cor) {
  const [r = 0, g = 0, b = 0] = cor.map((canal) => {
    const parte = canal / 255;
    return parte <= 0.04045 ? parte / 12.92 : ((parte + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** A razão entre as duas cores, de 1 a 21. */
function contraste(uma: Cor, outra: Cor) {
  const [umaLuz, outraLuz] = [luz(uma), luz(outra)];
  return (Math.max(umaLuz, outraLuz) + 0.05) / (Math.min(umaLuz, outraLuz) + 0.05);
}

const lerPonto = ({ pontos }: Imagem, i: number): Cor => [
  pontos[i] ?? 0,
  pontos[i + 1] ?? 0,
  pontos[i + 2] ?? 0,
];
const vezes = (uma: Cor, outra: Cor) => uma[0] * outra[0] + uma[1] * outra[1] + uma[2] * outra[2];
const menos = (uma: Cor, outra: Cor): Cor => [
  uma[0] - outra[0],
  uma[1] - outra[1],
  uma[2] - outra[2],
];

/** Quanto a tinta cobre o ponto, de 0 a 1, ou 0 se quem o mudou foi outra tinta. */
function cobertura(antes: Cor, depois: Cor, tinta: Cor) {
  const [mudanca, inteira] = [menos(depois, antes), menos(tinta, antes)];
  const parte = vezes(mudanca, inteira) / (vezes(inteira, inteira) || 1);
  const resto = menos(mudanca, inteira.map((canal) => canal * parte) as Cor);
  return vezes(resto, resto) < 30 ** 2 ? parte : 0;
}

/** O contraste de uma linha: o pior ponto das letras, fora os que cruzam um traço fino. */
function medirLinha({ cor, alfa }: Texto, caixa: Caixa, tinta: Cor, { sem, com }: Fotos) {
  const razoes: number[] = [];
  const direita = Math.min(sem.largura, caixa.x + caixa.largura);
  const fim = Math.min(sem.altura, caixa.y + caixa.altura);
  for (let y = Math.max(0, Math.floor(caixa.y)); y < fim; y += 1)
    for (let x = Math.max(0, Math.floor(caixa.x)); x < direita; x += 1) {
      const i = (y * sem.largura + x) * 3;
      const fundo = lerPonto(sem, i);
      if (cobertura(fundo, lerPonto(com, i), tinta) < COBERTURA * alfa) continue;
      const letra = cor.map((canal, c) => canal * alfa + (fundo[c] ?? 0) * (1 - alfa)) as Cor;
      razoes.push(contraste(letra, fundo));
    }
  razoes.sort((a, b) => a - b);
  return razoes[Math.floor(razoes.length * SOBRE_TRACO)];
}

/** O contraste da pior linha. Sem nenhuma, ou com uma que não deu para medir, não há contraste. */
function medir(texto: Texto, tinta: Cor, fotos: Fotos) {
  const linhas = texto.caixas.map((caixa) => medirLinha(texto, caixa, tinta, fotos));
  return linhas.length > 0 && linhas.every((linha) => linha !== undefined)
    ? Math.min(...linhas)
    : undefined;
}

interface Fotos {
  sem: Imagem;
  com: Imagem;
}

/** As duas capturas, com os textos no lugar em que elas os pegaram, e quais andaram no meio. */
async function fotografar(page: Page, alvos: Alvos) {
  const textos = await lerTextos(page, alvos);
  const tintas = escolherTintas(textos);
  await pintar(page, []);
  const sem = await capturar(page);
  await pintar(
    page,
    tintas.map((tinta) => `rgb(${tinta.join()})`),
  );
  const com = await capturar(page);
  const lugar = ({ nome, caixas }: Texto) => JSON.stringify([nome, caixas]);
  const depois = new Set((await lerTextos(page, alvos)).map(lugar));
  const andaram = new Set(textos.filter((texto) => !depois.has(lugar(texto))));
  return { textos, tintas, fotos: { sem, com }, andaram };
}

/** Na captura da página inteira, uma cena acha que entrou na tela e pode andar no meio da conta. */
const TENTATIVAS = 3;

/** O que está abaixo do mínimo, ou que não deu para medir, entre os textos destes elementos. */
export async function contrastesRuins(page: Page, alvos: Alvos): Promise<string[]> {
  try {
    let medida = await fotografar(page, alvos);
    for (let i = 1; medida.andaram.size > 0 && i < TENTATIVAS; i += 1) {
      await limpar(page);
      medida = await fotografar(page, alvos);
    }
    const { textos, tintas, fotos, andaram } = medida;
    return textos.flatMap((texto, i) => {
      const tinta = tintas[i] ?? [255, 0, 255];
      return acusar({
        ...texto,
        contraste: andaram.has(texto) ? undefined : medir(texto, tinta, fotos),
      });
    });
  } finally {
    await limpar(page);
  }
}
