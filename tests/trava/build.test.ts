// @vitest-environment jsdom
// R-02: o build de verdade, do comando aos arquivos, numa cópia do projeto. As regras, uma a uma,
// estão em ambiente.test.ts; aqui se prova que o build as obedece.
import { existsSync, globSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';
import { comMetadados } from './foto-de-mentira';
import { copiarProjeto, NUMERO, NUMERO_DE_PRODUCAO, escrever, rodar } from './projeto';

const BUILD = [process.execPath, 'scripts/build.mjs'];
const PRODUCAO = {
  AMBIENTE: 'producao',
  SITE_URL: 'https://example.com',
  WHATSAPP: NUMERO_DE_PRODUCAO,
};

let fotoDoTopo: Buffer;
let fotoDeFrente: Buffer;
beforeAll(async () => {
  fotoDoTopo = await comMetadados(FOTO_DO_TOPO);
  fotoDeFrente = await comMetadados(FOTO_DE_FRENTE);
});

/** As duas fotos em privado/, de mentira. */
function porFotos() {
  escrever(pasta, 'privado/foto-topo.webp', fotoDoTopo);
  escrever(pasta, 'privado/foto.webp', fotoDeFrente);
}

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
  escrever(pasta, 'dist/index.html', 'o build anterior');
});
afterEach(() => {
  rmSync(pasta, { recursive: true, force: true });
});

const existeDist = () => existsSync(join(pasta, 'dist'));

/** O valor da marca dos buscadores em cada página gravada. */
const robots = () =>
  Object.fromEntries(
    globSync('**/*.html', { cwd: join(pasta, 'dist') }).map((arquivo) => {
      const html = readFileSync(join(pasta, 'dist', arquivo), 'utf8');
      const pagina = new DOMParser().parseFromString(html, 'text/html');
      return [arquivo, pagina.querySelector('meta[name="robots"]')?.getAttribute('content')];
    }),
  );

it('R-02, R-16: a produção completa sai, e só as páginas de 404 pedem para não aparecer', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect(passou, saida).toBe(true);
  expect(robots()).toEqual({
    'index.html': undefined,
    'en/index.html': undefined,
    '404.html': 'noindex',
    'en/404.html': 'noindex',
  });
});

it('R-03: o endereço do site chega às versões de idioma gravadas', () => {
  const { passou, saida } = rodar(pasta, BUILD, { SITE_URL: 'https://example.com' });
  expect(passou, saida).toBe(true);
  expect(readFileSync(join(pasta, 'dist/index.html'), 'utf8')).toContain(
    'href="https://example.com/en/"',
  );
});

it('R-02: a prévia com o endereço do site continua com noindex em todas as páginas', () => {
  const { passou, saida } = rodar(pasta, BUILD, { SITE_URL: 'https://example.com' });
  expect(passou, saida).toBe(true);
  expect(robots()).toEqual({
    'index.html': 'noindex',
    'en/index.html': 'noindex',
    '404.html': 'noindex',
    'en/404.html': 'noindex',
  });
});

it('R-02: a produção para sem o número do WhatsApp e não deixa dist/', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, { ...PRODUCAO, WHATSAPP: undefined });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('falta o número do WhatsApp');
  expect(saida).not.toContain('falta a foto');
});

it.each([
  ['foto-topo.webp', 'foto.webp'],
  ['foto.webp', 'foto-topo.webp'],
])('R-02: a produção para sem privado/%s, diz só o nome dela e não deixa dist/', (falta, outra) => {
  porFotos();
  rmSync(join(pasta, 'privado', falta));
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain(`falta a foto: privado/${falta} não existe`);
  expect(saida).not.toContain(`privado/${outra}`);
  expect(saida).not.toContain('WhatsApp');
});

it('R-02: uma foto vazia não conta como foto', () => {
  porFotos();
  escrever(pasta, 'privado/foto.webp', '');
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect(passou).toBe(false);
  expect(saida).toContain('falta a foto: privado/foto.webp');
});

it('R-02: uma pasta com o nome da foto não conta como foto', () => {
  porFotos();
  rmSync(join(pasta, 'privado/foto-topo.webp'));
  escrever(pasta, 'privado/foto-topo.webp/arquivo.txt', 'não é a foto');
  const { passou, saida } = rodar(pasta, BUILD, PRODUCAO);
  expect(passou).toBe(false);
  expect(saida).toContain('falta a foto: privado/foto-topo.webp');
});

it('R-01, R-02: com FOTOS=silhueta, a produção para mesmo com as duas fotos', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, { ...PRODUCAO, FOTOS: 'silhueta' });
  expect(passou).toBe(false);
  expect(saida).toContain('falta a foto: privado/foto-topo.webp');
  expect(saida).toContain('falta a foto: privado/foto.webp');
});

it.each(['silhuetas', ''])('R-01: FOTOS="%s" para o build, em vez de usar a foto', (FOTOS) => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, { FOTOS });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('FOTOS desconhecido. Use "silhueta"');
});

it('R-02: a produção para sem SITE_URL e não deixa dist/', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, { ...PRODUCAO, SITE_URL: undefined });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('falta o endereço do site');
});

it('R-02: a produção sai com o número de privado/whatsapp.txt', () => {
  porFotos();
  escrever(pasta, 'privado/whatsapp.txt', `${NUMERO_DE_PRODUCAO}\n`);
  const { passou, saida } = rodar(pasta, BUILD, { ...PRODUCAO, WHATSAPP: undefined });
  expect(passou, saida).toBe(true);
  expect(readFileSync(join(pasta, 'dist/index.html'), 'utf8')).toContain(NUMERO_DE_PRODUCAO);
});

it('R-01: o número sai só no HTML, e não nos scripts, no nome dos arquivos nem no log', () => {
  const { passou, saida } = rodar(pasta, BUILD, { WHATSAPP: NUMERO });
  expect(passou).toBe(true);
  expect(saida).not.toContain(NUMERO);
  const arquivos = globSync('**/*.*', { cwd: join(pasta, 'dist') });
  const comNumero = arquivos.filter((arquivo) =>
    `${arquivo}\n${readFileSync(join(pasta, 'dist', arquivo), 'latin1')}`.includes(NUMERO),
  );
  expect(comNumero.sort()).toEqual(['404.html', 'en/404.html', 'en/index.html', 'index.html']);
});

it('R-02: WHATSAPP vazio vale mais que o arquivo, e a produção para', () => {
  porFotos();
  escrever(pasta, 'privado/whatsapp.txt', NUMERO_DE_PRODUCAO);
  const { passou, saida } = rodar(pasta, BUILD, { ...PRODUCAO, WHATSAPP: '' });
  expect(passou).toBe(false);
  expect(saida).toContain('falta o número do WhatsApp');
});

it.each([
  ['da variável', { WHATSAPP: `${NUMERO}7` }],
  ['do arquivo', {}],
])('R-01, R-05: um número errado %s para a prévia, sem aparecer no log', (_, ambiente) => {
  escrever(pasta, 'privado/whatsapp.txt', `${NUMERO}7`);
  const { passou, saida } = rodar(pasta, BUILD, ambiente);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('o número do WhatsApp não é válido');
  expect(saida).not.toContain(NUMERO.slice(2));
});

it('R-02: um AMBIENTE desconhecido para o build', () => {
  const { passou, saida } = rodar(pasta, BUILD, { AMBIENTE: 'production' });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('AMBIENTE desconhecido');
  expect(saida).not.toContain('production"');
});

it('um build que falha no meio não deixa dist/ nem o gerador', () => {
  escrever(
    pasta,
    'src/paginas/Inicio.tsx',
    // Com o estilo: sem ele, o build para antes de chegar à página.
    "import '../estilos/base.css'; export function Inicio(): never { throw new Error('quebrou de propósito'); }",
  );
  const { passou, saida } = rodar(pasta, BUILD);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('quebrou de propósito');
  expect(existsSync(join(pasta, 'dist-ssr'))).toBe(false);
});

// A conferência de tipos é lenta numa máquina ocupada: limite próprio.
it('R-02: npm run build com erro de tipo não deixa o dist/ anterior', { timeout: 60_000 }, () => {
  escrever(pasta, 'src/erro.ts', "export const numero: number = 'texto';");
  const { passou, saida } = rodar(pasta, ['npm', 'run', 'build']);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('src/erro.ts');
});

it('recusa uma pasta de saída que já existe e não a apaga', () => {
  escrever(pasta, 'outra/arquivo.txt', 'de quem usa');
  const { passou, saida } = rodar(pasta, [...BUILD, 'outra']);
  expect(passou).toBe(false);
  expect(saida).toContain('já existe');
  expect(readFileSync(join(pasta, 'outra/arquivo.txt'), 'utf8')).toBe('de quem usa');
});

it('recusa gravar na pasta do gerador, que o build apaga no fim', () => {
  const { passou, saida } = rodar(pasta, [...BUILD, 'dist-ssr']);
  expect(passou).toBe(false);
  expect(saida).toContain('é a do gerador');
});

it('recusa gravar dentro da pasta do gerador', () => {
  const { passou, saida } = rodar(pasta, [...BUILD, 'dist-ssr/site']);
  expect(passou).toBe(false);
  expect(saida).toContain('é a do gerador');
});
