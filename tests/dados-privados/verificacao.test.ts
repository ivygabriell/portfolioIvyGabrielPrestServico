// R-01: npm run check:privado de ponta a ponta, com o Git e o gitleaks de verdade.
// Os casos recusados ficam num repositório só, conferido uma vez; cada teste lê a saída.
import { chmodSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { linkDaConversa } from '../../src/conversa';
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
  repo.escrever('docs/PRIVADO/nota.txt', 'limpo');
  repo.escrever('permitida.txt', `${CHAVE} gitleaks:allow`);
  repo.escrever('dados.bin', Buffer.from(`\0contato: ${TELEFONE}\0`));
  repo.escrever('foto.jpg', Buffer.from('\xff\xd8\xff\xe1\0\0Exif\0\0', 'latin1'));
  repo.escrever('config.txt', ['api_key = "', 'k3J9xQ7vT2mW8zR5pL1n', '"'].join(''));
  symlinkSync(`/x/${EMAIL}`, join(repo.pasta, 'atalho'));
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

  // Uma branch sem passado, juntada depois: o dado está no primeiro commit dela.
  repo.git('switch', '--quiet', '--orphan', 'orfa');
  repo.escrever('raiz.md', TELEFONE);
  commits.raiz = repo.commit('raiz');
  rmSync(join(repo.pasta, 'raiz.md'));
  repo.escrever('orfa.md', 'limpo');
  repo.commit('tira');
  repo.git('switch', '--quiet', 'tarefa');
  repo.git('merge', '--quiet', '--allow-unrelated-histories', '-m', 'junta', 'orfa');

  // Um ramo lateral, onde o dado entra e sai antes do merge. O refs/replace não o esconde.
  repo.git('switch', '--quiet', '-c', 'outra');
  repo.escrever('lateral.md', TELEFONE);
  commits.lateral = repo.commit('põe');
  repo.git(
    'replace',
    repo.git('rev-parse', 'HEAD:lateral.md'),
    repo.git('rev-parse', 'HEAD:orfa.md'),
  );
  rmSync(join(repo.pasta, 'lateral.md'));
  repo.commit('tira');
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
  repo.rodar('git', vazio, { GIT_AUTHOR_NAME: TELEFONE });

  repo.escrever('leia.md', EMAIL); // só no disco, sem git add
  recusado = repo.verificar({ GITLEAKS_CONFIG: '/nao-existe' });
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
  ['privado/ em outra caixa e pasta', 'arquivo da pasta privado/ em docs/PRIVADO/nota.txt\n'],
  ['chave numa linha marcada como permitida', 'chave (github-pat) em permitida.txt:1\n'],
  ['texto legível dentro de um binário', 'telefone em dados.bin\n'],
  ['destino de um link simbólico', 'e-mail em atalho:1\n'],
  ['metadados, dizendo como resolver', 'exporte de novo sem metadados'],
  ['chave genérica, dizendo que pode ser alarme falso', 'pode ser alarme falso: renomeie'],
  ['dado no histórico, dizendo como resolver', 'refaça o commit'],
  ['binário novo, dizendo como resolver', 'rode shasum -a 256'],
  ['telefone, dizendo o que fazer num alarme falso', 'corrija a regra com um teste'],
  ['nome do autor', 'telefone em autor do commit:1 (commit '],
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
  ['o dado que entrou e saiu num ramo lateral', 'telefone em lateral.md:1', 'lateral'],
  ['o dado do primeiro commit de uma branch órfã', 'telefone em raiz.md:1', 'raiz'],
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

it('só dá a dica que se aplica ao achado', () => {
  const repo = novo();
  repo.escrever('leia.md', ['R', ' 5'].join('$')); // só no disco, fora do histórico
  const [, dicas] = repo.verificar().saida.split('\n\n');
  expect(dicas).toBe(
    'Telefone ou preço: se for alarme falso, corrija a regra com um teste; não use --no-verify.\n',
  );
});

// O número do WhatsApp nos dois lugares em que ele poderia escapar: copiado do privado/whatsapp.txt e
// do link de uma página gerada.
it.each([
  ['só com os dígitos, como no privado/whatsapp.txt', (numero: string) => `${numero}\n`],
  ['no link da conversa', (numero: string) => `<a href="${linkDaConversa(numero, 'Olá, Ivy!')}">`],
])('R-01: recusa o número do WhatsApp %s, no arquivo e no commit', (_, escrito) => {
  const numero = `55${TELEFONE.replace(/\D/g, '')}`;
  const repo = novo();
  repo.escrever('nota.md', escrito(numero));
  repo.git('add', 'nota.md');
  const noDisco = repo.verificar();
  const commit = repo.commit('põe');
  rmSync(join(repo.pasta, 'nota.md'));
  repo.commit('tira');
  const noCommit = repo.verificar();
  expect(noDisco.saida).toContain('telefone em nota.md:1');
  expect(noCommit.saida).toContain(`telefone em nota.md:1 (commit ${commit})`);
  expect([noDisco.codigo, noCommit.codigo]).toEqual([1, 1]);
  expect(noDisco.saida + noCommit.saida).not.toContain(numero);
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

it('R-01: o .gitignore do projeto ignora privado/, como pasta e como link', () => {
  const repo = novo();
  repo.escrever('.gitignore', readFileSync('.gitignore'));
  repo.escrever('privado/nao-citar.txt', 'x');
  expect(repo.git('check-ignore', 'privado/nao-citar.txt')).toBe('privado/nao-citar.txt');
  symlinkSync(repo.pasta, join(repo.pasta, 'src-privado'));
  renameSync(join(repo.pasta, 'privado'), join(repo.pasta, 'fora'));
  renameSync(join(repo.pasta, 'src-privado'), join(repo.pasta, 'privado'));
  expect(repo.git('check-ignore', 'privado')).toBe('privado');
});

it('confere os commits a partir de BASE_DOS_COMMITS, que o CI define na main', () => {
  const repo = novo();
  repo.escrever('nota.md', TELEFONE);
  const commit = repo.commit('põe');
  rmSync(join(repo.pasta, 'nota.md'));
  repo.commit('tira');
  repo.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  expect(repo.verificar().codigo).toBe(0);
  const { codigo, saida } = repo.verificar({ BASE_DOS_COMMITS: 'main' });
  expect(saida).toContain(`telefone em nota.md:1 (commit ${commit})`);
  expect(codigo).toBe(1);
});

it('o CI roda a verificação em toda branch, com todo o histórico e a base de cada envio', () => {
  const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
  // Até a linha vazia: nenhum filtro a mais, como paths-ignore.
  expect(ci).toContain("\non:\n  push:\n    branches: ['**']\n\n");
  const job = /^ {2}privado:\n(?: {4}.*\n|\n)+/m.exec(ci)?.[0];
  expect(job).not.toMatch(/\bif:/);
  expect(job).toContain('fetch-depth: 0');
  expect(job).toContain('- run: npm run check:privado\n');
  expect(job).toContain(
    "BASE_DOS_COMMITS: ${{ github.ref == 'refs/heads/main' && github.event.before || 'origin/main' }}",
  );
  expect(job).not.toContain('continue-on-error');
});

it('num erro inesperado, falha sem repetir a mensagem, que pode trazer o dado', () => {
  const repo = novo();
  const arquivo = `${EMAIL}.md`;
  repo.escrever(arquivo, 'um');
  repo.commit('x');
  repo.escrever(arquivo, 'outro tamanho');
  chmodSync(join(repo.pasta, arquivo), 0o000);
  const { codigo, saida } = repo.verificar();
  expect(saida).toContain('erro inesperado');
  expect(saida).not.toContain(EMAIL);
  expect(codigo).toBe(2);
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
