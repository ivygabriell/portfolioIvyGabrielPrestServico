// R-01: o git push de verdade, para um remoto local, com o gancho versionado.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { CHAVE, TELEFONE, criarRepositorio, type Repositorio } from './repositorio';

const LIGAR = resolve('scripts/ligar-ganchos.mjs');

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

/** O remoto já tem a main. O gancho é o deste repositório, com o seu próprio script. */
function comRemoto() {
  repo.git('init', '--quiet', '--bare', '.git/remoto');
  repo.git('remote', 'add', 'origin', join(repo.pasta, '.git/remoto'));
  repo.git('push', '--quiet', 'origin', 'main');
  repo.git('config', 'core.hooksPath', resolve('.githooks'));
}
const push = (...args: string[]) => repo.rodar('git', ['push', 'origin', ...args]);

it('R-01: envia o que está limpo e recusa o dado apagado, sem mandar nada', () => {
  comRemoto();
  repo.commit('limpo');
  expect(push('tarefa').codigo).toBe(0);
  const enviado = repo.git('rev-parse', 'HEAD');

  repo.escrever('nota.md', `${TELEFONE}\n${CHAVE}\n`);
  const commit = repo.commit('põe');
  rmSync(join(repo.pasta, 'nota.md'));
  repo.commit('tira');
  const { codigo, saida } = push('tarefa');
  expect(saida).toContain(`telefone em nota.md:1 (commit ${commit})`);
  expect(saida).toContain(`chave (github-pat) em nota.md:2 (commit ${commit})`);
  expect(saida).not.toContain(TELEFONE);
  expect(saida).not.toContain(CHAVE);
  expect(codigo).not.toBe(0);
  expect(repo.git('--git-dir=.git/remoto', 'rev-parse', 'tarefa')).toBe(enviado);
});

it('R-01: recusa o dado na mensagem de uma tag', () => {
  comRemoto();
  repo.git('tag', '-a', 'v1', '-m', TELEFONE);
  const { codigo, saida } = push('v1');
  expect(saida).toContain('telefone em mensagem da tag:1');
  expect(codigo).not.toBe(0);
});

it('R-01: funciona numa worktree e deixa apagar uma branch remota', () => {
  comRemoto();
  repo.git('worktree', 'add', '--quiet', '.git/arvore', '-b', 'outra');
  const naArvore = (...args: string[]) =>
    repo.rodar('git', args, {}, join(repo.pasta, '.git/arvore'));
  writeFileSync(join(repo.pasta, '.git/arvore/nota.md'), TELEFONE);
  naArvore('add', '--all');
  naArvore('commit', '--quiet', '-m', 'x');
  expect(naArvore('push', 'origin', 'outra').saida).toContain('telefone em nota.md:1');
  push('tarefa');
  expect(push('--delete', 'tarefa').codigo).toBe(0);
});

const ligar = () => repo.rodar(process.execPath, [LIGAR]);
const caminhoDosGanchos = () => repo.rodar('git', ['config', 'core.hooksPath']).saida.trim();

it('R-01: liga o gancho, e ligar de novo não muda nada', () => {
  expect(ligar().codigo).toBe(0);
  expect(ligar().saida).toBe('');
  expect(caminhoDosGanchos()).toBe('.githooks');
});

it('não troca o core.hooksPath que a pessoa já tem, e avisa', () => {
  repo.git('config', 'core.hooksPath', '/meus/ganchos');
  const { codigo, saida } = ligar();
  expect(saida).toContain('o envio NÃO está protegido');
  expect(caminhoDosGanchos()).toBe('/meus/ganchos');
  expect(codigo).toBe(0);
});

it('não desliga os ganchos que já estão em .git/hooks, e avisa', () => {
  repo.escrever('.git/hooks/pre-commit', '#!/bin/sh\n');
  expect(ligar().saida).toContain('o envio NÃO está protegido');
  expect(caminhoDosGanchos()).toBe('');
});

it('não falha fora do Git', () => {
  rmSync(join(repo.pasta, '.git'), { recursive: true });
  expect(existsSync(join(repo.pasta, '.git'))).toBe(false);
  expect(ligar().codigo).toBe(0);
});

it('não muda o repositório de fora quando a pasta está dentro dele', () => {
  mkdirSync(join(repo.pasta, 'copia'));
  expect(repo.rodar(process.execPath, [LIGAR], {}, join(repo.pasta, 'copia')).codigo).toBe(0);
  expect(caminhoDosGanchos()).toBe('');
});
