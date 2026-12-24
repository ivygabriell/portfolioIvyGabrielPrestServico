// R-01: npm run check:privado de ponta a ponta, com o Git e o gitleaks de verdade.
// Os casos recusados ficam num repositório só, conferido uma vez; cada teste lê a saída.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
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

const repositorios: Repositorio[] = [];
function novo() {
  const repo = criarRepositorio();
  repositorios.push(repo);
  return repo;
}
afterAll(() => repositorios.forEach((repo) => repo.apagar()));

let recusado: { codigo: number | null; saida: string };
const commits: Record<string, string> = {};

beforeAll(() => {
  const repo = novo();
  repo.escrever('src/pagina.txt', `um\ndois\n${TELEFONE}\n${EMAIL}\n${CHAVE}\n`);
  repo.escrever('package-lock.json', `MZ\n${CHAVE}\n`);
  repo.escrever(`docs/${EMAIL}.md`, 'limpo');
  repo.escrever(`docs/${CHAVE}.md`, EMAIL);
  repo.escrever('foto.txt', PNG);
  repo.escrever('privado/nota.txt', 'limpo');
  repo.commit('casos');

  repo.escrever('nota.md', `um\n${TELEFONE}\n`);
  repo.escrever('chave.txt', CHAVE);
  repo.escrever('saiu.png', PNG);
  repo.escrever(LISTA, linhaDaLista(PNG, 'saiu.png'));
  commits.posto = repo.commit('põe');
  rmSync(join(repo.pasta, 'nota.md'));
  rmSync(join(repo.pasta, 'chave.txt'));
  rmSync(join(repo.pasta, 'saiu.png'));
  repo.escrever(LISTA, '');
  repo.commit('tira');

  repo.git('switch', '--quiet', '-c', 'outra');
  repo.escrever('leia.md', 'lado de lá\n');
  repo.commit('lá');
  repo.git('switch', '--quiet', 'tarefa');
  repo.escrever('leia.md', 'lado de cá\n');
  repo.commit('cá');
  repo.rodar('git', ['merge', '--quiet', 'outra']);
  repo.escrever('leia.md', EMAIL);
  commits.merge = repo.commit('junta');
  repo.escrever('leia.md', 'limpo\n');
  commits.mensagem = repo.commit(`assunto\n\nligar para ${TELEFONE}`);

  const vazio = ['commit', '--quiet', '--allow-empty', '-m', 'x'];
  repo.rodar('git', vazio, { GIT_AUTHOR_EMAIL: EMAIL });
  repo.rodar('git', vazio, { GIT_COMMITTER_EMAIL: EMAIL });

  repo.escrever('leia.md', EMAIL); // só no disco, sem git add
  recusado = repo.verificar();
}, 60_000);

it('R-01: sai com 1 quando acha', () => {
  expect(recusado.codigo).toBe(1);
});

it.each([
  ['o telefone', TELEFONE],
  ['o e-mail', EMAIL],
  ['a chave', CHAVE],
])('R-01: a saída nunca repete %s', (_, dado) => {
  expect(recusado.saida).not.toContain(dado);
});

it.each([
  ['telefone', 'telefone em src/pagina.txt:3\n'],
  ['e-mail', 'e-mail em src/pagina.txt:4\n'],
  ['chave', 'chave (github-pat) em src/pagina.txt:5\n'],
  ['chave em arquivo que o gitleaks pularia', 'chave (github-pat) em package-lock.json:2\n'],
  ['mudança ainda não adicionada ao Git', 'e-mail em leia.md:1\n'],
  ['dado no nome do arquivo', 'e-mail em nome do arquivo, objeto '],
  ['chave no nome do arquivo', 'chave (github-pat) em nome do arquivo, objeto '],
  ['dado em arquivo cujo nome também o traz', 'e-mail em [nome omitido, objeto '],
  ['imagem com extensão de texto', 'binário fora da lista em foto.txt\n'],
  ['arquivo de privado/', 'arquivo da pasta privado/ em privado/nota.txt\n'],
  ['autor', 'e-mail fora do noreply do GitHub em autor do commit (commit '],
  ['quem fez o commit', 'e-mail fora do noreply do GitHub em committer do commit (commit '],
])('R-01: recusa %s', (_, linha) => {
  expect(recusado.saida).toContain(linha);
});

it.each([
  ['o telefone que um commit posterior apagou', 'telefone em nota.md:2', 'posto'],
  ['a chave que um commit posterior apagou', 'chave (github-pat) em chave.txt:1', 'posto'],
  ['a imagem que saiu da lista', 'binário fora da lista em saiu.png', 'posto'],
  ['o dado posto só no merge', 'e-mail em leia.md:1', 'merge'],
  ['o dado na mensagem', 'telefone em mensagem do commit:3', 'mensagem'],
])('R-01: recusa no histórico %s, com o commit', (_, lugar, nome) => {
  expect(recusado.saida).toContain(`${lugar} (commit ${commits[nome]})\n`);
});

it('R-01: aceita a imagem da lista, avisa sem os termos e recusa o conteúdo trocado', () => {
  const repo = novo();
  repo.escrever('logo.png', PNG);
  repo.escrever(LISTA, linhaDaLista(PNG, 'logo.png'));
  repo.commit('x');
  const limpo = repo.verificar();
  expect(limpo.saida).toContain('privado/nao-citar.txt não existe');
  expect(limpo.codigo).toBe(0);
  repo.escrever('logo.png', Buffer.concat([PNG, PNG]));
  expect(repo.verificar().saida).toContain('binário diferente do da lista em logo.png');
});

it('R-01: numa worktree, confere os termos da pasta principal sem repeti-los', () => {
  const repo = novo();
  repo.escrever('privado/nao-citar.txt', 'Palavra Fictícia\n');
  repo.git('worktree', 'add', '--quiet', 'privado/worktree', '-b', 'outra');
  repo.escrever('privado/worktree/leia.md', 'sobre a palavra ficticia');
  const { codigo, saida } = repo.verificar({}, 'privado/worktree');
  expect(saida).toContain('termo da lista privada em leia.md:1');
  expect(saida).not.toMatch(/palavra fict/i);
  expect(codigo).toBe(1);
});

it('falha quando a base dos commits não existe', () => {
  const repo = novo();
  repo.git('update-ref', '-d', 'refs/remotes/origin/main');
  expect(repo.verificar().codigo).toBe(2);
});

it('falha num clone raso, que esconderia commits', () => {
  const repo = novo();
  repo.commit('x');
  repo.git('clone', '--quiet', '--depth=1', `file://${repo.pasta}`, 'raso');
  const { codigo, saida } = repo.verificar({}, 'raso');
  expect(saida).toContain('fetch-depth: 0');
  expect(codigo).toBe(2);
});
