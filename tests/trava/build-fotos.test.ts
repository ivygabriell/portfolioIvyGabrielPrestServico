// R-01, R-07, R-11: o build de verdade com as fotos e sem elas, numa cópia do projeto e com imagens
// de mentira. A conversão, caso a caso, está em fotos.test.ts.
import { existsSync, globSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { FOTO_DE_FRENTE } from '../../src/fotos/medidas.mjs';
import { AUTOR, comMetadados, porFotos } from './foto-de-mentira';
import { copiarProjeto, escrever, NUMERO_DE_PRODUCAO, rodar } from './projeto';

const BUILD = [process.execPath, 'scripts/build.mjs'];
/** O mesmo build, que falha na hora em que alguém importa o sharp. */
const BUILD_SEM_SHARP = [
  process.execPath,
  '--import',
  `data:text/javascript,${encodeURIComponent(`
    import { registerHooks } from 'node:module';
    registerHooks({
      resolve(nome, contexto, seguir) {
        if (nome === 'sharp') throw new Error('abriu o sharp');
        return seguir(nome, contexto);
      },
    });
  `)}`,
  'scripts/build.mjs',
];

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const existeDist = () => existsSync(join(pasta, 'dist'));
/** Cada arquivo do site gerado. */
const lerSite = () =>
  globSync('**/*.*', { cwd: join(pasta, 'dist') })
    .sort()
    .map((nome) => ({ nome, bytes: readFileSync(join(pasta, 'dist', nome)) }));

const SERVIDAS = [
  'foto-topo-480.webp',
  'foto-topo-640.webp',
  'foto-topo-839.webp',
  'foto-756.webp',
];
/** Quais imagens do site gerado não são mais a silhueta de public/. */
const trocadas = () =>
  SERVIDAS.filter(
    (arquivo) =>
      !readFileSync(join(pasta, 'dist', arquivo)).equals(readFileSync(join('public', arquivo))),
  );

it('R-07, R-11: com as fotos, o site as serve sem metadados, e o log só diz o nome e o peso', async () => {
  await porFotos(pasta);
  const { passou, saida } = rodar(pasta, BUILD);
  expect(passou, saida).toBe(true);
  expect(trocadas()).toEqual(SERVIDAS);
  const site = lerSite().map(({ bytes }) => bytes.toString('latin1'));
  expect(site.filter((bytes) => bytes.includes(AUTOR))).toEqual([]);
  expect(
    saida.match(/^Foto .*$/gm)?.map((linha) => linha.replace(/\d+ bytes$/, 'N bytes')),
  ).toEqual(SERVIDAS.map((arquivo) => `Foto ${arquivo}: N bytes`));
});

it('R-07, R-11: sem as fotos, o site serve as silhuetas e não abre o sharp', () => {
  const { passou, saida } = rodar(pasta, BUILD_SEM_SHARP);
  expect(passou, saida).toBe(true);
  expect(trocadas()).toEqual([]);
});

it('o build que não pode abrir o sharp falha quando há uma foto', async () => {
  await porFotos(pasta);
  const { passou, saida } = rodar(pasta, BUILD_SEM_SHARP);
  expect(passou).toBe(false);
  expect(saida).toContain('abriu o sharp');
});

it('R-01: com FOTOS=silhueta, o site serve as silhuetas mesmo com as fotos em privado/', async () => {
  await porFotos(pasta);
  const { passou, saida } = rodar(pasta, BUILD, { FOTOS: 'silhueta' });
  expect(passou, saida).toBe(true);
  expect(trocadas()).toEqual([]);
});

it('R-11: a prévia com uma foto só usa a silhueta no lugar da outra', async () => {
  escrever(pasta, 'privado/foto.webp', await comMetadados(FOTO_DE_FRENTE));
  const { passou, saida } = rodar(pasta, BUILD);
  expect(passou, saida).toBe(true);
  expect(trocadas()).toEqual(['foto-756.webp']);
});

it('R-02: uma foto estragada para o build, também na prévia, e não deixa dist/', () => {
  escrever(pasta, 'privado/foto.webp', 'não é uma imagem');
  const { passou, saida } = rodar(pasta, BUILD);
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain('privado/foto.webp não serve: precisa ser um WebP inteiro');
});

it.each([
  ['foto-topo', 'foto-topo-839'],
  ['foto', 'foto-756'],
])('R-02: a produção não aceita a silhueta no lugar de privado/%s.webp', async (foto, silhueta) => {
  await porFotos(pasta);
  escrever(pasta, `privado/${foto}.webp`, readFileSync(`public/${silhueta}.webp`));
  const { passou, saida } = rodar(pasta, BUILD, {
    AMBIENTE: 'producao',
    SITE_URL: 'https://example.com',
    WHATSAPP: NUMERO_DE_PRODUCAO,
  });
  expect({ passou, dist: existeDist() }).toEqual({ passou: false, dist: false });
  expect(saida).toContain(`privado/${foto}.webp é a silhueta de public/: ponha a foto no lugar.`);
});

it('R-01: fora as imagens, o site é igual com as fotos e com as silhuetas', async () => {
  const semImagens = () => lerSite().filter(({ nome }) => !nome.endsWith('.webp'));
  expect(rodar(pasta, BUILD).passou).toBe(true);
  const comSilhueta = semImagens();
  expect(comSilhueta.map(({ nome }) => nome)).toContain('index.html');
  await porFotos(pasta);
  expect(rodar(pasta, BUILD).passou).toBe(true);
  expect(semImagens()).toEqual(comSilhueta);
});

it('o sharp não chega ao JavaScript do navegador', async () => {
  await porFotos(pasta);
  rodar(pasta, BUILD);
  const scripts = lerSite().filter(({ nome }) => nome.endsWith('.js'));
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter(({ bytes }) => /sharp|libvips/.test(bytes.toString()))).toEqual([]);
});

it('R-01: não gera numa pasta do projeto que o Git não ignora', () => {
  rodar(pasta, ['git', 'init', '--quiet']);
  escrever(pasta, '.gitignore', readFileSync('.gitignore'));
  const recusada = rodar(pasta, [...BUILD, 'site']);
  expect(recusada.passou).toBe(false);
  expect(recusada.saida).toContain(
    'a pasta de saída site fica no projeto e o Git não a ignora: as fotos e o número iriam junto.',
  );
  expect(existsSync(join(pasta, 'site'))).toBe(false);

  for (const ignorada of [[], ['dist/outra']]) {
    const { passou, saida } = rodar(pasta, [...BUILD, ...ignorada]);
    expect(passou, saida).toBe(true);
  }
});
