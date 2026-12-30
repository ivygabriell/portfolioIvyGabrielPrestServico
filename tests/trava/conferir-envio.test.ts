// R-02: o que a conferência antes do envio aceita e recusa. O site é o do build de verdade, numa
// cópia do projeto, com fotos e número de mentira; cada teste estraga uma coisa só.
import { cpSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { porFotos } from './foto-de-mentira';
import { copiarProjeto, escrever, NUMERO, NUMERO_DE_PRODUCAO, rodar } from './projeto';

const BUILD = [process.execPath, 'scripts/build.mjs'];
const PRODUCAO = {
  AMBIENTE: 'producao',
  SITE_URL: 'https://example.com',
  WHATSAPP: NUMERO_DE_PRODUCAO,
};

let pasta: string;
beforeAll(async () => {
  pasta = copiarProjeto();
  await porFotos(pasta);
  const previa = rodar(pasta, BUILD, { ...PRODUCAO, AMBIENTE: 'previa' });
  expect(previa.passou, previa.saida).toBe(true);
  renameSync(join(pasta, 'dist'), join(pasta, 'previa'));
  const producao = rodar(pasta, BUILD, PRODUCAO);
  expect(producao.passou, producao.saida).toBe(true);
  renameSync(join(pasta, 'dist'), join(pasta, 'producao'));
}, 60_000);
afterAll(() => rmSync(pasta, { recursive: true, force: true }));

/** Põe um dos dois sites prontos no lugar do dist/. */
function usar(site: 'producao' | 'previa') {
  rmSync(join(pasta, 'dist'), { recursive: true, force: true });
  cpSync(join(pasta, site), join(pasta, 'dist'), { recursive: true });
}
beforeEach(() => usar('producao'));

const conferir = () => rodar(pasta, [process.execPath, 'scripts/conferir-envio.mjs']);

/** Troca um trecho de um arquivo do site. O trecho precisa existir, ou o teste não prova nada. */
function trocar(arquivo: string, de: string | RegExp, para: string) {
  const antes = readFileSync(join(pasta, 'dist', arquivo), 'utf8');
  const depois = antes.replaceAll(de, para);
  expect(depois).not.toBe(antes);
  escrever(pasta, `dist/${arquivo}`, depois);
}

/** Recusa só por este motivo, e sem mostrar o número. */
function esperarRecusa(...motivos: string[]) {
  const { passou, saida } = conferir();
  expect(passou).toBe(false);
  expect(saida.trim().split('\n- ')).toEqual(['O dist/ não pode ser enviado:', ...motivos]);
}

it('R-02: a produção pronta passa, e a saída não traz o número nem o endereço', () => {
  const { passou, saida } = conferir();
  expect(passou, saida).toBe(true);
  expect(saida.trim()).toBe('Nada impede o envio do dist/.');
});

it('R-02: a prévia gravada por cima da produção não passa', () => {
  usar('previa');
  esperarRecusa(
    'index.html tem noindex: é a prévia, e não a produção.',
    'en/index.html tem noindex: é a prévia, e não a produção.',
  );
});

it('R-02: sem o dist/, não passa', () => {
  rmSync(join(pasta, 'dist'), { recursive: true });
  esperarRecusa('ele não existe: gere a produção antes.');
});

const PAGINAS = ['index.html', 'en/index.html'];

it.each(PAGINAS)('R-02: sem %s, não passa', (pagina) => {
  rmSync(join(pasta, 'dist', pagina));
  esperarRecusa(`${pagina} não existe como arquivo comum.`);
});

it.each(PAGINAS)('R-02: %s com noindex não passa', (pagina) => {
  trocar(pagina, '</head>', '<META content="NoIndex, nofollow" name=robots></head>');
  esperarRecusa(`${pagina} tem noindex: é a prévia, e não a produção.`);
});

it.each(PAGINAS)('R-02: %s sem o endereço do site não passa', (pagina) => {
  trocar(pagina, 'https://example.com/', '/');
  esperarRecusa(`${pagina} não tem o endereço do site.`);
});

it.each(PAGINAS)('R-02: %s sem o link do WhatsApp não passa', (pagina) => {
  trocar(pagina, /https:\/\/wa\.me\/\d+/g, '#');
  esperarRecusa(`${pagina} não tem o link do WhatsApp com um número válido.`);
});

it('R-01, R-02: o número dos testes não passa, e a recusa não o mostra', () => {
  for (const pagina of PAGINAS) trocar(pagina, NUMERO_DE_PRODUCAO, NUMERO);
  esperarRecusa(...PAGINAS.map((p) => `${p} não tem o link do WhatsApp com um número válido.`));
});

it.each(['404.html', 'en/404.html'])('R-02, R-16: sem %s, não passa', (pagina) => {
  rmSync(join(pasta, 'dist', pagina));
  esperarRecusa(`${pagina} não existe como arquivo comum.`);
});

it.each(['404.html', 'en/404.html'])('R-16: %s vazia não passa', (pagina) => {
  escrever(pasta, `dist/${pagina}`, '');
  esperarRecusa(`${pagina} está vazia.`);
});

it.each([
  ['o número', 'privado/whatsapp.txt'],
  ['a foto original', 'foto-topo.webp'],
  ['uma foto na pasta dos scripts', 'assets/foto-topo.webp'],
  ['o mapa de um script', 'assets/navegador.js.map'],
  ['um script fora do lugar', 'assets/en/navegador.js'],
  ['uma regra da Cloudflare', '_redirects'],
  ['um site dentro do outro', 'dist/index.html'],
  ['uma página a mais', 'en/rascunho.html'],
])('R-01, R-02: %s, em %s, não passa', (_, arquivo) => {
  escrever(pasta, `dist/${arquivo}`, 'não é do site');
  esperarRecusa(`${arquivo} não é do site: apague-o.`);
});

it('R-02: sem o _headers, não passa', () => {
  rmSync(join(pasta, 'dist/_headers'));
  esperarRecusa('_headers não existe como arquivo comum.');
});

it('R-02: com um _headers diferente do de public/, não passa', () => {
  trocar('_headers', 'nosniff', 'sniff');
  esperarRecusa('_headers não é igual ao de public/: o site iria sem os cabeçalhos de segurança.');
});

const FOTOS = ['foto-topo-480.webp', 'foto-topo-640.webp', 'foto-topo-839.webp', 'foto-756.webp'];

it.each(FOTOS)('R-02: a silhueta em %s não passa', (foto) => {
  cpSync(join(pasta, 'public', foto), join(pasta, 'dist', foto));
  esperarRecusa(`${foto} é a silhueta, e não a foto.`);
});

it('R-02: uma foto que falta, ou vazia, não passa', () => {
  rmSync(join(pasta, 'dist', 'foto-756.webp'));
  escrever(pasta, 'dist/foto-topo-480.webp', '');
  esperarRecusa('foto-topo-480.webp está vazia.', 'foto-756.webp não existe como arquivo comum.');
});

it.each(['.DS_Store', 'en/.DS_Store', 'assets/.env', '.git/config'])(
  'R-02: o arquivo oculto %s não passa',
  (arquivo) => {
    escrever(pasta, `dist/${arquivo}`, 'oculto');
    esperarRecusa(`${arquivo.replace('/config', '')} é um arquivo oculto: apague-o.`);
  },
);

it('R-02: um link simbólico não passa, nem para uma pasta nem quebrado', () => {
  escrever(pasta, 'fora/segredo.txt', 'fora do site');
  symlinkSync(join(pasta, 'fora'), join(pasta, 'dist/en/fora'));
  symlinkSync('nao-existe', join(pasta, 'dist/quebrado.txt'));
  esperarRecusa(
    'en/fora é um link simbólico: ponha o arquivo no lugar.',
    'quebrado.txt é um link simbólico: ponha o arquivo no lugar.',
  );
});

it('R-02: uma página ou uma foto que é um link simbólico não passa, mesmo com o conteúdo certo', () => {
  for (const arquivo of ['index.html', 'foto-756.webp']) {
    rmSync(join(pasta, 'dist', arquivo));
    symlinkSync(join(pasta, 'producao', arquivo), join(pasta, 'dist', arquivo));
  }
  esperarRecusa(
    'foto-756.webp é um link simbólico: ponha o arquivo no lugar.',
    'index.html é um link simbólico: ponha o arquivo no lugar.',
    'index.html não existe como arquivo comum.',
    'foto-756.webp não existe como arquivo comum.',
  );
});

it('R-02: o próprio dist/ não pode ser um link simbólico', () => {
  rmSync(join(pasta, 'dist'), { recursive: true });
  symlinkSync(join(pasta, 'producao'), join(pasta, 'dist'));
  esperarRecusa('ele não é uma pasta de verdade: gere a produção de novo.');
});

it('R-02: diz tudo o que está errado de uma vez', () => {
  usar('previa');
  escrever(pasta, 'dist/.DS_Store', '');
  cpSync(join(pasta, 'public/foto-756.webp'), join(pasta, 'dist/foto-756.webp'));
  const { saida } = conferir();
  expect(saida).toContain('.DS_Store é um arquivo oculto');
  expect(saida).toContain('index.html tem noindex');
  expect(saida).toContain('foto-756.webp é a silhueta');
});
