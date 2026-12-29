// O que os testes medem dentro dos aparelhos. O contrato está em src/aparelhos/LEIA.md.
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { en } from '../../../src/textos/en';
import { TEXTOS as dosTrabalhos } from '../../../src/secoes/trabalhos/lista.textos';
import { pt } from '../../../src/textos/pt';
import { folhas } from '../../textos/folhas';

export const LARGURAS = [320, 360, 768, 1280, 1920];
const MAIOR = Math.max(...LARGURAS);

/** Quanto cada quadro foge da largura do lugar, e quanto cada aparelho sai do quadro, em pixels. */
export const folgas = (page: Page) =>
  page.locator('.quadro').evaluateAll((quadros) =>
    quadros.flatMap((quadro) => {
      const lugar = quadro.getBoundingClientRect();
      const desenho = quadro.firstElementChild?.getBoundingClientRect() ?? new DOMRect();
      const aparelhos = [...quadro.querySelectorAll('.notebook, .celular')].map((aparelho) => {
        const { left, right, top, bottom } = aparelho.getBoundingClientRect();
        return Math.max(
          lugar.left - left,
          right - lugar.right,
          lugar.top - top,
          bottom - lugar.bottom,
        );
      });
      return [
        Math.abs(desenho.width - lugar.width),
        Math.abs(desenho.height - lugar.height),
        ...aparelhos,
      ];
    }),
  );

/**
 * Os textos que não aparecem, os que alguma borda corta e as telas sem nenhum texto inteiro à vista.
 * O .tela-detalhe só pode sair ou ser cortado abaixo da maior largura, e o .tela-cortada, só pela
 * borda de baixo da tela. A tela que a seção escondeu inteira fica de fora.
 */
export async function lerTextos(page: Page, largura: number) {
  await page.setViewportSize({ width: largura, height: 800 });
  return page.locator('.tela').evaluateAll((telas, naMaior) => {
    const sumidos: string[] = [];
    const cortados: string[] = [];
    const vazias: string[] = [];
    const visivel = (parte: Element | null | undefined) =>
      parte?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    /** Do elemento do texto até a tela, os que cortam o que passa deles. */
    const bordas = (parte: Element | null, tela: Element): Element[] => {
      if (!parte) return [];
      const corta = getComputedStyle(parte).overflow !== 'visible' ? [parte] : [];
      return parte === tela ? corta : [...corta, ...bordas(parte.parentElement, tela)];
    };
    for (const tela of telas.filter((parte) => visivel(parte.closest('.aparelho')))) {
      const textos = document.createTreeWalker(tela, NodeFilter.SHOW_TEXT);
      let inteiros = 0;
      while (textos.nextNode()) {
        const texto = textos.currentNode;
        const dono = texto.parentElement;
        const detalhe = dono?.closest('.tela-detalhe');
        // O notebook da melhora é sempre estreito: os detalhes dele aparecem na tela do sistema.
        if (detalhe && (!naMaior || tela.closest('.notebook-melhora'))) continue;
        const parte = document.createRange();
        parte.selectNodeContents(texto);
        const { left, right, top, bottom, width } = parte.getBoundingClientRect();
        const cortado = bordas(dono, tela).some((borda) => {
          const limite = borda.getBoundingClientRect();
          const passaDeBaixo =
            bottom > limite.bottom + 0.5 && !(borda === tela && dono?.closest('.tela-cortada'));
          const reticencias =
            getComputedStyle(borda).textOverflow === 'ellipsis' &&
            borda.scrollWidth > borda.clientWidth;
          return (
            left < limite.left - 0.5 ||
            right > limite.right + 0.5 ||
            top < limite.top - 0.5 ||
            passaDeBaixo ||
            reticencias
          );
        });
        if (!visivel(dono) || width === 0) sumidos.push(String(texto.nodeValue));
        else if (cortado) cortados.push(String(texto.nodeValue));
        else if (!detalhe && bottom <= tela.getBoundingClientRect().bottom + 0.5) inteiros += 1;
      }
      if (inteiros === 0) vazias.push(tela.className);
    }
    return { sumidos, cortados, vazias };
  }, largura === MAIOR);
}

/** As cores que o navegador usa em cada parte dos aparelhos, também nas que o CSS acrescenta. */
export const cores = (page: Page) =>
  page.locator('.aparelho *').evaluateAll((partes) =>
    partes.flatMap((parte) =>
      [undefined, '::before', '::after'].map((extra) => {
        const estilo = getComputedStyle(parte, extra);
        const { backgroundColor, backgroundImage, color, borderColor, boxShadow, stroke, fill } =
          estilo;
        const usadas = [
          backgroundColor,
          backgroundImage,
          color,
          borderColor,
          boxShadow,
          stroke,
          fill,
        ];
        return `${parte.classList}${extra ?? ''} ${estilo.colorScheme}: ${usadas.join(' | ')}`;
      }),
    ),
  );

/** A largura e a altura de cada foto. */
export const caixasDasFotos = (page: Page) =>
  page
    .locator('.aparelho img')
    .evaluateAll((fotos) =>
      (fotos as HTMLElement[]).map(({ offsetWidth, offsetHeight }) => [offsetWidth, offsetHeight]),
    );

/** O que um arquivo de JavaScript traz das telas: um texto delas ou as classes de um aparelho. */
export async function acharTelas(codigo: string): Promise<string[]> {
  // A lista de Trabalhos também é um .textos.ts, mas os nomes e as frases dela são da seção.
  const doSite = folhas([pt, en, dosTrabalhos]);
  const dasTelas: string[] = [];
  for (const arquivo of globSync('src/**/*.textos.ts'))
    dasTelas.push(...folhas((await import(resolve(arquivo))).TEXTOS));
  const soDasTelas = dasTelas.filter((texto) => /\p{L}/u.test(texto) && !doSite.includes(texto));
  // "Home", "from" e outras palavras soltas são também do React, e não provam nada. A bancada usa o
  // de desenvolvimento, e o site, o de produção.
  const palavrasDoReact = new Set(
    globSync('node_modules/react-dom/cjs/react-dom-client.*.js').flatMap((arquivo) =>
      readFileSync(arquivo, 'utf8').split(/\W+/),
    ),
  );
  return [
    ...soDasTelas.filter(
      (texto) =>
        !palavrasDoReact.has(texto) &&
        ['"', "'", '`'].some((aspa) => codigo.includes(aspa + texto + aspa)),
    ),
    ...['tela-de-notebook', 'tela-de-celular'].filter((classe) => codigo.includes(classe)),
  ];
}

/** No gráfico do painel, quanto cada dia e o balão fogem do meio da coluna, em larguras de coluna. */
export function medirGrafico(grafico: Element) {
  const caixaDoTexto = (parte: Element) => {
    const trecho = document.createRange();
    trecho.selectNodeContents(parte);
    return trecho.getBoundingClientRect();
  };
  const meio = ({ left, width }: DOMRect) => left + width / 2;
  const altura = ({ top, height }: DOMRect) => top + height / 2;
  const achar = (seletor: string) => {
    const parte = grafico.querySelector(seletor);
    if (!parte) throw new Error(`o gráfico não tem ${seletor}`);
    return parte;
  };
  const colunas = [...grafico.querySelectorAll('.tela-painel-coluna, .tela-painel-maior')].map(
    (coluna) => coluna.getBoundingClientRect(),
  );
  const maior = achar('.tela-painel-maior').getBoundingClientRect();
  const fuga = (parte: Element, coluna = new DOMRect()) =>
    Math.abs(meio(caixaDoTexto(parte)) - meio(coluna)) / coluna.width;
  const alto = achar('.tela-painel-escala > :first-child');
  const zero = altura(caixaDoTexto(achar('.tela-painel-escala > :last-child')));
  return {
    fugaDosDias: [...grafico.querySelectorAll('.tela-painel-semana > span')].map((dia, i) =>
      fuga(dia, colunas[i]),
    ),
    fugaDoBalao: fuga(achar('.tela-painel-balao'), maior),
    maiorNaEscala:
      (Number(alto.textContent) * (zero - maior.top)) / (zero - altura(caixaDoTexto(alto))),
  };
}
