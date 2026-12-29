// R-01: o check:privado recusa as duas fotos, com imagens de mentira no lugar delas: a de privado/,
// posta no Git à força, e a que o build converteu, copiada por cima da silhueta.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { converterFoto } from '../../scripts/fotos.mjs';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';
import { comMetadados } from '../trava/foto-de-mentira';
import { LISTA, criarRepositorio, linhaDaLista, type Repositorio } from './repositorio';

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

const FOTOS = [
  ['foto-topo', FOTO_DO_TOPO],
  ['foto', FOTO_DE_FRENTE],
] as const;

it.each(FOTOS)('R-01: recusa privado/%s.webp, também depois de apagada', async (nome, medidas) => {
  repo.escrever(`privado/${nome}.webp`, await comMetadados(medidas));
  const commit = repo.commit('põe');
  repo.git('rm', '--quiet', `privado/${nome}.webp`);
  repo.commit('tira');
  const { codigo, saida } = repo.verificar();
  expect(codigo).toBe(1);
  expect(saida).toContain(`pasta privado/ em privado/${nome}.webp (commit ${commit})`);
  expect(saida).toContain(`binário fora da lista em privado/${nome}.webp (commit ${commit})`);
  expect(saida).toContain(`metadados no binário em privado/${nome}.webp (commit ${commit})`);
});

it.each(FOTOS)('R-01: recusa a %s convertida no lugar da silhueta', async (_, medidas) => {
  const [{ arquivo, bytes } = { arquivo: '', bytes: Buffer.alloc(0) }] = await converterFoto(
    await comMetadados(medidas),
    medidas,
  );
  const caminho = `public/${arquivo}`;
  const silhueta = readFileSync(caminho);
  repo.escrever(caminho, silhueta);
  repo.escrever(LISTA, linhaDaLista(silhueta, caminho));
  repo.commit('a silhueta');
  expect(repo.verificar().codigo).toBe(0);

  repo.escrever(caminho, bytes);
  const { codigo, saida } = repo.verificar();
  expect(codigo).toBe(1);
  expect(saida).toContain(`binário diferente do da lista em ${caminho}`);

  // Nem com a soma nova na lista.
  repo.escrever(LISTA, linhaDaLista(bytes, caminho));
  const comLista = repo.verificar();
  expect(comLista.codigo).toBe(1);
  expect(comLista.saida).toContain(`foto no lugar da silhueta em ${caminho}`);
});
