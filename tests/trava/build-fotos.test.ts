// R-01, R-07, R-11: o build de verdade com as fotos e sem elas, numa cópia do projeto e com imagens
// de mentira. A conversão, caso a caso, está em fotos.test.ts.
import { existsSync, globSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';
import { AUTOR, comMetadados } from './foto-de-mentira';
import { copiarProjeto, escrever, rodar } from './projeto';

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

let fotoDoTopo: Buffer;
let fotoDeFrente: Buffer;
beforeAll(async () => {
  fotoDoTopo = await comMetadados(FOTO_DO_TOPO);
  fotoDeFrente = await comMetadados(FOTO_DE_FRENTE);
});

let pasta: string;
beforeEach(() => {
  pasta = copiarProjeto();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function porFotos() {
  escrever(pasta, 'privado/foto-topo.webp', fotoDoTopo);
  escrever(pasta, 'privado/foto.webp', fotoDeFrente);
}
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

it('R-07, R-11: com as fotos, o site as serve sem metadados, e o log só diz o nome e o peso', () => {
  porFotos();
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

it('o build que não pode abrir o sharp falha quando há uma foto', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD_SEM_SHARP);
  expect(passou).toBe(false);
  expect(saida).toContain('abriu o sharp');
});

it('R-01: com FOTOS=silhueta, o site serve as silhuetas mesmo com as fotos em privado/', () => {
  porFotos();
  const { passou, saida } = rodar(pasta, BUILD, { FOTOS: 'silhueta' });
  expect(passou, saida).toBe(true);
  expect(trocadas()).toEqual([]);
});

it('R-11: a prévia com uma foto só usa a silhueta no lugar da outra', () => {
  escrever(pasta, 'privado/foto.webp', fotoDeFrente);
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

it('R-01: o endereço das imagens é o mesmo com a foto e com a silhueta', () => {
  rodar(pasta, BUILD);
  const comSilhueta = lerSite().filter(({ nome }) => !nome.endsWith('.webp'));
  porFotos();
  rodar(pasta, BUILD);
  expect(lerSite().filter(({ nome }) => !nome.endsWith('.webp'))).toEqual(comSilhueta);
});

it('o sharp não chega ao JavaScript do navegador', () => {
  porFotos();
  rodar(pasta, BUILD);
  const scripts = lerSite().filter(({ nome }) => nome.endsWith('.js'));
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter(({ bytes }) => /sharp|libvips/.test(bytes.toString()))).toEqual([]);
});
