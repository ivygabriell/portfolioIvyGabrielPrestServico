// Monta o PDF da documentação técnica a partir dos capítulos em documentacao/tecnica/.
//
//   node docs/assets/src/pdf.mjs
//
// Entre capítulos, a ligação vira interna. A de um arquivo do projeto vira o endereço dele no GitHub,
// para funcionar fora do repositório. O conversor de Markdown vem do npx, com a versão fixada.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const AQUI = import.meta.dirname;
const RAIZ = resolve(AQUI, '../../..');
const FONTE = join(AQUI, 'documentacao/tecnica');
const SAIDA = join(RAIZ, 'docs/technical/documentacao-tecnica.pdf');
const NO_GITHUB = 'https://github.com/ivygabriell/portfolioIvyGabrielPrestServico/blob/main/';
const CAPITULOS = [
  'apresentacao',
  'visao-geral',
  'regras-de-negocio',
  'arquitetura',
  'decisoes',
  'operacao',
  'referencia',
  'glossario',
];
const { name, tagline } = JSON.parse(readFileSync(join(AQUI, 'identity.json'), 'utf8'));

function converter(markdown) {
  const { status, stdout, stderr } = spawnSync('npx', ['--yes', 'marked@18.4.2', '--gfm'], {
    input: markdown,
    encoding: 'utf8',
  });
  if (status !== 0) throw new Error(`o conversor de Markdown falhou: ${stderr}`);
  return stdout;
}

/** O arquivo de uma ligação. Ela falha aqui, e não na mão de quem lê. */
function acharArquivo(caminho) {
  const arquivo = resolve(FONTE, decodeURI(caminho));
  if (!existsSync(arquivo)) throw new Error(`a documentação cita ${caminho}, que não existe.`);
  return arquivo;
}

function religar(caminho) {
  if (/^(https?:|#)/.test(caminho)) return caminho;
  const arquivo = acharArquivo(caminho);
  const capitulo = CAPITULOS.find((nome) => arquivo === join(FONTE, `${nome}.md`));
  return capitulo ? `#${capitulo}` : NO_GITHUB + relative(RAIZ, arquivo);
}

/**
 * O lugar das ligações e a largura das letras, em números inteiros: com as casas decimais, o
 * check:privado os confunde com um telefone. O espaço no lugar delas mantém o tamanho do arquivo, de
 * que o índice do PDF depende.
 */
const semCasasDecimais = (pdf) =>
  Buffer.from(
    pdf
      .toString('latin1')
      .replace(/\/(?:Rect|Widths) \[[^\]]*\]|\/XYZ [\d. ]+/g, (lugar) =>
        lugar.replace(/\.\d+/g, (casas) => ' '.repeat(casas.length)),
      ),
    'latin1',
  );

const capitulos = CAPITULOS.map((nome) => {
  const markdown = readFileSync(join(FONTE, `${nome}.md`), 'utf8');
  const titulo = /^# (.+)$/m.exec(markdown)?.[1];
  const html = converter(markdown)
    .replace(/ src="([^"]+)"/g, (_, src) => ` src="${pathToFileURL(acharArquivo(src)).href}"`)
    .replace(/ href="([^"]+)"/g, (_, href) => ` href="${religar(href)}"`);
  return { nome, titulo, html };
});

const pagina = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Documentação técnica · ${name}</title>
<link rel="stylesheet" href="identity.css">
<link rel="stylesheet" href="pdf.css">
</head>
<body>
<header class="capa">
  <p>${name}</p>
  <h1>Documentação técnica</h1>
  <p class="frase">${tagline}</p>
  <img src="../capa.png" alt="">
</header>
<nav><h2>Sumário</h2><ol>
${capitulos.map(({ nome, titulo }) => `<li><a href="#${nome}">${titulo}</a></li>`).join('\n')}
</ol></nav>
${capitulos.map(({ nome, html }) => `<section id="${nome}">${html}</section>`).join('\n')}
</body>
</html>`;

const temporario = join(AQUI, '.documentacao.html');
const navegador = await chromium.launch();
try {
  writeFileSync(temporario, pagina);
  const aba = await navegador.newPage({ colorScheme: 'light' });
  await aba.goto(pathToFileURL(temporario).href);
  await aba.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(SAIDA), { recursive: true });
  const cinza = 'font: 8px Arial; color: #655a51; width: 100%; padding: 0 18mm; text-align: right';
  const pdf = await aba.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    outline: true,
    tagged: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="${cinza}"><span class="pageNumber"></span></div>`,
  });
  writeFileSync(SAIDA, semCasasDecimais(pdf));
  const paginas = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
  console.log(`${relative(RAIZ, SAIDA)}: ${paginas} páginas`);
} finally {
  await navegador.close();
  rmSync(temporario, { force: true });
}
