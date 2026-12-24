// @vitest-environment jsdom
// O HTML de cada página (R-03).
import { expect, it } from 'vitest';
import { gerarPaginas } from './gerar';

const SCRIPTS = { pt: '/assets/navegador.pt.js', en: '/assets/navegador.en.js' };

async function gerar(arquivo: string): Promise<string> {
  const html = (await gerarPaginas(SCRIPTS)).get(arquivo);
  if (html === undefined) throw new Error(`o gerador não devolveu ${arquivo}`);
  return html;
}

async function lerPagina(arquivo: string): Promise<Document> {
  return new DOMParser().parseFromString(await gerar(arquivo), 'text/html');
}

const descricao = (pagina: Document) =>
  pagina.querySelector('meta[name="description"]')?.getAttribute('content');

const versao = (pagina: Document, idioma: string) =>
  pagina.querySelector(`link[rel="alternate"][hreflang="${idioma}"]`)?.getAttribute('href');

/** O que a página traz em linha: script com conteúdo, estilo e manipuladores. */
const emLinha = (pagina: Document) =>
  [...pagina.querySelectorAll('*')].flatMap((elemento) => [
    ...(elemento.matches('style, script:not([src])') ? [elemento.outerHTML] : []),
    ...elemento.getAttributeNames().filter((nome) => nome === 'style' || nome.startsWith('on')),
  ]);

it('R-03: a página em / declara português', async () => {
  expect((await lerPagina('index.html')).documentElement.lang).toBe('pt-BR');
});

it('R-03: a página em /en/ declara inglês', async () => {
  expect((await lerPagina('en/index.html')).documentElement.lang).toBe('en');
});

it('R-03: a página em português aponta para a versão em inglês', async () => {
  expect(versao(await lerPagina('index.html'), 'en')).toBe('/en/');
});

it('R-03: a página em inglês aponta para a versão em português', async () => {
  expect(versao(await lerPagina('en/index.html'), 'pt-BR')).toBe('/');
});

it('R-03: título, descrição e frase de / estão em português', async () => {
  const pagina = await lerPagina('index.html');
  expect(pagina.title).toBe(
    'Ivy Gabriel — aplicativos, sistemas, sites, automações e IA para empresas',
  );
  expect(descricao(pagina)).toBe(
    'Construo aplicativos, sistemas, sites, automações e IA para a sua empresa.',
  );
  expect(pagina.querySelector('h1')?.textContent).toBe('Construo o aplicativo da sua empresa.');
});

it('R-03: título, descrição e frase de /en/ estão em inglês', async () => {
  const pagina = await lerPagina('en/index.html');
  expect(pagina.title).toBe(
    'Ivy Gabriel — apps, systems, websites, automation and AI for companies',
  );
  expect(descricao(pagina)).toBe(
    'I build apps, systems, websites, automation and AI for your company.',
  );
  expect(pagina.querySelector('h1')?.textContent).toBe('I build the app your company needs.');
});

it('a página em português não traz nada em linha', async () => {
  expect(emLinha(await lerPagina('index.html'))).toEqual([]);
});

it('a página em inglês não traz nada em linha', async () => {
  expect(emLinha(await lerPagina('en/index.html'))).toEqual([]);
});

it('cada página carrega só o script do seu idioma', async () => {
  const scripts = (pagina: Document) =>
    [...pagina.querySelectorAll('script')].map((script) => script.getAttribute('src'));
  expect(scripts(await lerPagina('index.html'))).toEqual([SCRIPTS.pt]);
  expect(scripts(await lerPagina('en/index.html'))).toEqual([SCRIPTS.en]);
});
