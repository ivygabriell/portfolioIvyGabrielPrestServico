// R-01: o git push de verdade, para um remoto local, com o gancho versionado.
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { instalarGitleaks } from '../../scripts/gitleaks.mjs';
import {
  CHAVE,
  EMAIL,
  LISTA,
  PNG,
  TELEFONE,
  criarRepositorio,
  linhaDaLista,
  type Repositorio,
} from './repositorio';

const LIGAR = resolve('scripts/ligar-ganchos.mjs');
const COMMIT_VAZIO = ['commit', '--quiet', '--allow-empty', '-m', 'x'];

// Numa worktree nova, o download não pode contar no tempo do primeiro teste.
beforeAll(() => instalarGitleaks(), 90_000);

let repo: Repositorio;
beforeEach(() => {
  repo = criarRepositorio();
});
afterEach(() => repo.apagar());

function criarRemoto(nome: string) {
  repo.git('init', '--quiet', '--bare', `.git/${nome}`);
  repo.git('remote', 'add', nome, join(repo.pasta, '.git', nome));
}

/** O remoto já tem a main. O gancho é o deste repositório, com o seu próprio script. */
function comRemoto() {
  criarRemoto('origin');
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
  expect(repo.git('--git-dir=.git/origin', 'rev-parse', 'tarefa')).toBe(enviado);
});

/** Cada caso prepara o repositório e devolve o que enviar. */
const RECUSADOS: [string, () => string[], string][] = [
  [
    'e-mail pessoal do autor',
    () => {
      repo.rodar('git', COMMIT_VAZIO, { GIT_AUTHOR_EMAIL: EMAIL });
      return ['tarefa'];
    },
    'e-mail fora do noreply do GitHub em autor do commit',
  ],
  [
    'e-mail pessoal de quem fez o commit',
    () => {
      repo.rodar('git', COMMIT_VAZIO, { GIT_COMMITTER_EMAIL: EMAIL });
      return ['tarefa'];
    },
    'e-mail fora do noreply do GitHub em committer do commit',
  ],
  [
    'e-mail pessoal de quem assina a tag',
    () => {
      repo.rodar('git', ['tag', '-a', 'v1', '-m', 'x'], { GIT_COMMITTER_EMAIL: EMAIL });
      return ['v1'];
    },
    'e-mail fora do noreply do GitHub em autor da tag',
  ],
  [
    'e-mail pessoal na tag de dentro de outra tag',
    () => {
      repo.rodar('git', ['tag', '-a', 'v1', '-m', 'x'], { GIT_COMMITTER_EMAIL: EMAIL });
      repo.git('tag', '-a', 'v2', 'v1', '-m', 'x');
      return ['v2'];
    },
    'e-mail fora do noreply do GitHub em autor da tag',
  ],
  [
    'e-mail pessoal na tag assinada que um merge juntou',
    () => {
      // Para copiar a tag no commit do merge, o Git só olha se há um bloco de assinatura.
      const assinatura = '-----BEGIN PGP SIGNATURE-----\n\nx\n-----END PGP SIGNATURE-----';
      repo.git('switch', '--quiet', '-c', 'outra');
      repo.commit('limpo');
      const tag = ['tag', '-a', 'v1', '-m', `x\n${assinatura}`];
      repo.rodar('git', tag, { GIT_COMMITTER_EMAIL: EMAIL });
      repo.git('switch', '--quiet', 'tarefa');
      repo.git('merge', '--quiet', '--no-ff', '-m', 'junta', 'v1');
      return ['tarefa'];
    },
    'e-mail fora do noreply do GitHub em autor do commit (commit ',
  ],
  [
    'dado na mensagem da tag',
    () => {
      repo.git('tag', '-a', 'v1', '-m', TELEFONE);
      return ['v1'];
    },
    'telefone em mensagem da tag:1',
  ],
  [
    'dado de exemplo das telas na mensagem da tag',
    () => {
      repo.git('tag', '-a', 'v1', '-m', ["'R", " 75'"].join('$'));
      return ['v1'];
    },
    'preço em mensagem da tag:1',
  ],
  [
    'dado no nome da branch',
    () => {
      repo.git('branch', EMAIL);
      return [EMAIL];
    },
    'e-mail em nome da branch ou tag',
  ],
  [
    'imagem desconhecida, mesmo apagada depois',
    () => {
      repo.escrever('foto.png', PNG);
      repo.commit('põe');
      rmSync(join(repo.pasta, 'foto.png'));
      repo.commit('tira');
      return ['tarefa'];
    },
    'binário fora da lista em foto.png (commit ',
  ],
  [
    'termo da lista privada',
    () => {
      repo.escrever('nota.md', 'sobre a palavra ficticia');
      repo.commit('x');
      repo.escrever('privado/nao-citar.txt', 'Palavra Fictícia');
      return ['tarefa'];
    },
    'termo da lista privada em nota.md:1',
  ],
  [
    'dado na segunda branch do mesmo envio',
    () => {
      repo.commit('limpo');
      repo.git('switch', '--quiet', '-c', 'zz');
      repo.escrever('nota.md', TELEFONE);
      repo.commit('x');
      return ['tarefa', 'zz'];
    },
    'telefone em nota.md:1',
  ],
];

it.each(RECUSADOS)('R-01: recusa no envio %s', (_, preparar, esperado) => {
  comRemoto();
  const { codigo, saida } = push(...preparar());
  expect(saida).toContain(esperado);
  expect(saida).not.toMatch(/palavra fict/i);
  expect(codigo).not.toBe(0);
});

it('R-01: confere o que só outro remoto tem', () => {
  criarRemoto('fechado');
  criarRemoto('novo'); // nenhum dos dois tem a main
  repo.escrever('nota.md', TELEFONE);
  repo.commit('x');
  repo.git('push', '--quiet', 'fechado', 'tarefa');
  repo.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  repo.git('config', 'core.hooksPath', resolve('.githooks'));
  const { codigo, saida } = repo.rodar('git', ['push', 'novo', 'tarefa']);
  expect(saida).toContain('telefone em nota.md:1');
  expect(codigo).not.toBe(0);
});

it('R-01: recusa o que o CI recusaria, também no que já foi enviado, e diz como resolver', () => {
  const antes = Buffer.from('<svg/>');
  const depois = Buffer.from('<svg> </svg>');
  comRemoto();
  repo.escrever('a.svg', antes);
  repo.escrever(LISTA, linhaDaLista(antes, 'a.svg'));
  repo.commit('põe');
  expect(push('tarefa').codigo).toBe(0);

  repo.escrever('a.svg', depois);
  repo.escrever(LISTA, linhaDaLista(depois, 'a.svg'));
  repo.commit('troca');
  const { codigo, saida } = push('tarefa');
  expect(saida).toContain('binário diferente do da lista em a.svg (commit ');
  expect(saida).toContain('acrescente a linha nova e mantenha a antiga');
  expect(codigo).not.toBe(0);

  repo.escrever(LISTA, linhaDaLista(antes, 'a.svg') + linhaDaLista(depois, 'a.svg'));
  repo.commit('mantém as duas');
  expect(push('tarefa').codigo).toBe(0);
  expect(repo.verificar().codigo).toBe(0);
});

it('R-01: usa a lista de binários da branch enviada, não a da branch aberta', () => {
  const imagem = Buffer.from('<svg/>');
  comRemoto();
  repo.escrever('a.svg', imagem);
  repo.commit('imagem');
  repo.git('branch', 'sem-lista');
  repo.escrever(LISTA, linhaDaLista(imagem, 'a.svg'));
  repo.commit('lista');
  expect(push('sem-lista').saida).toContain('binário fora da lista em a.svg (commit ');
  repo.git('switch', '--quiet', 'sem-lista');
  expect(push('tarefa').codigo).toBe(0);
});

/** Copia para o repositório temporário o que o npm e o gancho usam, sem o gitleaks. */
function comOProjeto() {
  comRemoto();
  repo.git('config', '--unset', 'core.hooksPath');
  for (const nome of ['.githooks', '.gitignore', 'package.json', 'scripts'])
    cpSync(nome, join(repo.pasta, nome), { recursive: true });
  repo.git('add', '--all');
  repo.git('commit', '--quiet', '-m', 'projeto');
}

it('R-01: o prepare do npm liga o gancho, que vale numa worktree, e check:privado confere', () => {
  comOProjeto();
  expect(repo.rodar('npm', ['run', '--silent', 'prepare'])).toEqual({ codigo: 0, saida: '' });
  repo.git('worktree', 'add', '--quiet', '.git/arvore', '-b', 'outra');
  const arvore = join(repo.pasta, '.git/arvore');
  symlinkSync(resolve('.ferramentas'), join(arvore, '.ferramentas'));
  repo.rodar('git', ['commit', '--quiet', '--allow-empty', '-m', TELEFONE], {}, arvore);

  const envio = repo.rodar('git', ['push', 'origin', 'outra'], {}, arvore);
  expect(envio.saida).toContain('telefone em mensagem do commit:1');
  expect(envio.codigo).not.toBe(0);
  const conferencia = repo.rodar('npm', ['run', '--silent', 'check:privado'], {}, arvore);
  expect(conferencia.saida).toContain('telefone em mensagem do commit:1');
  expect(conferencia.codigo).toBe(1);
});

it('apaga uma branch remota sem o gitleaks, e sem ele recusa qualquer outro envio', () => {
  comOProjeto();
  repo.git('push', '--quiet', 'origin', 'tarefa');
  repo.git('config', 'core.hooksPath', '.githooks');
  const semRede = {
    NODE_OPTIONS: '--import=data:text/javascript,globalThis.fetch=()=>Promise.reject()',
  };
  repo.commit('limpo');
  const envio = repo.rodar('git', ['push', 'origin', 'tarefa'], semRede);
  expect(envio.saida).toContain('não deu para baixar o gitleaks');
  expect(envio.codigo).not.toBe(0);
  expect(repo.rodar('git', ['push', 'origin', '--delete', 'tarefa'], semRede).codigo).toBe(0);
});

it('sem o Node no PATH, recusa e diz para enviar pelo terminal', () => {
  const gancho = resolve('.githooks/pre-push');
  const { codigo, saida } = repo.rodar('/bin/sh', [gancho, 'origin', 'url'], { PATH: repo.pasta });
  expect(saida).toContain('envie pelo terminal');
  expect(codigo).not.toBe(0);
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
