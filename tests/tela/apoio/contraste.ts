// O contraste dos textos que o axe não decide (R-14). Sobre degradê, desenho, foto ou outro elemento,
// ele os devolve como incompletos. Aqui a conta sai da imagem: duas capturas, uma com essas letras
// transparentes e outra com elas pintadas. O que muda são os pontos das letras, e a primeira mostra
// o que está atrás de cada um. O texto coberto por outra coisa não muda ponto nenhum.
// https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
import type { Page } from '@playwright/test';
import sharp from 'sharp';

/** Vermelho, verde e azul, de 0 a 255. */
type Cor = [number, number, number];
interface Caixa {
  x: number;
  y: number;
  largura: number;
  altura: number;
}
interface Texto {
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
/** Quanto a letra precisa cobrir do ponto. A borda suave dela mistura as duas cores. */
const COBERTURA = 0.5;
/** A parte das letras que pode cruzar um traço fino do fundo, como a grade de Sob medida. */
const SOBRE_TRACO = 0.05;
/** As faixas da página mais perto que isto, em pixels, saem na mesma captura. */
const JUNTAR = 200;

/** Marca os elementos com texto próprio e lê a cor, o tamanho e o lugar de cada um. */
const lerTextos = (page: Page, seletores: string[]): Promise<Texto[]> =>
  page.evaluate(
    ({ seletores, marca }) => {
      const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      if (!tela) throw new Error('sem canvas');
      /** O navegador escreve a cor de mais de um jeito; pintada, ela vira sempre quatro números. */
      const separar = (cor: string) => {
        tela.clearRect(0, 0, 1, 1);
        tela.fillStyle = cor;
        tela.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 0] = tela.getImageData(0, 0, 1, 1).data;
        return { cor: [r, g, b] as [number, number, number], alfa: a / 255 };
      };
      const achados = seletores.flatMap((seletor) => [...document.querySelectorAll(seletor)]);
      let marcados = 0;
      return [...new Set(achados)].flatMap((elemento) => {
        const caixas = [...elemento.childNodes].flatMap((no) => {
          if (!(no instanceof Text) || !no.data.trim()) return [];
          const trecho = document.createRange();
          trecho.selectNodeContents(no);
          return [...trecho.getClientRects()].map(({ x, y, width, height }) => ({
            x: x + scrollX,
            y: y + scrollY,
            largura: width,
            altura: height,
          }));
        });
        if (caixas.length === 0) return [];
        const estilo = getComputedStyle(elemento);
        const emSvg = elemento instanceof SVGElement;
        const { cor, alfa } = separar(emSvg ? estilo.fill : estilo.webkitTextFillColor);
        let total = alfa * (emSvg ? Number(estilo.fillOpacity) : 1);
        for (let parte: Element | null = elemento; parte; parte = parte.parentElement)
          total *= Number(getComputedStyle(parte).opacity);
        const tamanho = parseFloat(estilo.fontSize);
        const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(estilo.fontWeight) >= 700);
        const nome = [elemento.localName, ...elemento.classList].join('.');
        elemento.setAttribute(marca, String(marcados++));
        return [
          {
            nome: `${nome} "${(elemento.textContent ?? '').trim().slice(0, 40)}"`,
            cor,
            alfa: total,
            minimo: grande ? 3 : 4.5,
            caixas,
          },
        ];
      });
    },
    { seletores, marca: MARCA },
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
        const propriedade = elemento instanceof SVGElement ? 'fill' : '-webkit-text-fill-color';
        elemento.style.setProperty(propriedade, tinta, 'important');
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
        [elemento, 'fill'],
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

/** As partes da página que têm texto a medir, de cima a baixo. */
function juntarFaixas(textos: Texto[]): Caixa[] {
  const faixas: Caixa[] = [];
  const caixas = textos.flatMap((texto) => texto.caixas).sort((a, b) => a.y - b.y);
  for (const { x, y, largura, altura } of caixas) {
    const faixa = faixas.at(-1);
    if (!faixa || y > faixa.y + faixa.altura + JUNTAR) faixas.push({ x, y, largura, altura });
    else {
      const direita = Math.max(faixa.x + faixa.largura, x + largura);
      faixa.x = Math.min(faixa.x, x);
      faixa.largura = direita - faixa.x;
      faixa.altura = Math.max(faixa.altura, y + altura - faixa.y);
    }
  }
  return faixas.map(({ x, y, largura, altura }) => {
    const [esquerda, topo] = [Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y))];
    return {
      x: esquerda,
      y: topo,
      largura: Math.ceil(x + largura) - esquerda,
      altura: Math.ceil(y + altura) - topo,
    };
  });
}

async function capturar(page: Page, { x, y, largura, altura }: Caixa) {
  const imagem = await page.screenshot({
    fullPage: true,
    clip: { x, y, width: largura, height: altura },
    // Sem mexer na página: o padrão poria nela um estilo para esconder o cursor.
    caret: 'initial',
    scale: 'css',
  });
  const { data, info } = await sharp(imagem)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { x, y, largura: info.width, altura: info.height, pontos: data };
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

/** O contraste em cada ponto à vista das letras, do menor para o maior. */
function medir({ cor, alfa, caixas }: Texto, tinta: Cor, pares: [Imagem, Imagem][]) {
  const razoes: number[] = [];
  for (const [sem, com] of pares)
    for (const caixa of caixas) {
      const direita = Math.min(sem.largura, caixa.x + caixa.largura - sem.x);
      const fim = Math.min(sem.altura, caixa.y + caixa.altura - sem.y);
      for (let y = Math.max(0, Math.floor(caixa.y - sem.y)); y < fim; y += 1)
        for (let x = Math.max(0, Math.floor(caixa.x - sem.x)); x < direita; x += 1) {
          const i = (y * sem.largura + x) * 3;
          const fundo = lerPonto(sem, i);
          if (cobertura(fundo, lerPonto(com, i), tinta) < COBERTURA * alfa) continue;
          const letra = cor.map((canal, c) => canal * alfa + (fundo[c] ?? 0) * (1 - alfa)) as Cor;
          razoes.push(contraste(letra, fundo));
        }
    }
  return razoes.sort((a, b) => a - b);
}

/** O contraste de cada texto e o mínimo dele. Sem nenhum ponto à vista, o contraste não existe. */
export async function medirContrastes(page: Page, seletores: string[]) {
  try {
    const textos = await lerTextos(page, seletores);
    const tintas = escolherTintas(textos);
    const faixas = juntarFaixas(textos);
    await pintar(page, []);
    const sem: Imagem[] = [];
    for (const faixa of faixas) sem.push(await capturar(page, faixa));
    await pintar(
      page,
      tintas.map((tinta) => `rgb(${tinta.join()})`),
    );
    const pares: [Imagem, Imagem][] = [];
    for (const antes of sem) pares.push([antes, await capturar(page, antes)]);
    return textos.map((texto, i) => {
      const razoes = medir(texto, tintas[i] ?? [255, 0, 255], pares);
      return {
        nome: texto.nome,
        minimo: texto.minimo,
        contraste: razoes[Math.floor(razoes.length * SOBRE_TRACO)],
        pontos: razoes.length,
        pior: razoes[0],
      };
    });
  } finally {
    await limpar(page);
  }
}
