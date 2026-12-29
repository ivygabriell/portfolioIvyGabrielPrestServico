// R-01: recusa dado privado no repositório público. As regras estão em
// regras-de-dados-privados.mjs, e a busca de chaves em gitleaks.mjs.
//
//   npm run check:privado                          arquivos versionados e commits fora da main
//   node scripts/dados-privados.mjs pre-push <remoto>   commits que vão sair (.githooks/pre-push)
//
// Código 0: nada acusado. 1: achou. 2: não deu para conferir.
// A saída diz o tipo, o lugar e o commit, nunca o dado: o log do CI é público.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { Falha, acharChaves, instalarGitleaks } from './gitleaks.mjs';
import {
  acharNoTexto,
  conferirBinario,
  ehBinario,
  emailDeAutorAceito,
  lerNumeros,
  lerTermos,
  textoDe,
} from './regras-de-dados-privados.mjs';

const LISTA = 'scripts/binarios-conhecidos.txt';
const TERMOS = join('privado', 'nao-citar.txt');
const WHATSAPP = join('privado', 'whatsapp.txt');
const SUBMODULO = '160000';

/**
 * O que se confere: o conteúdo de um arquivo (com caminho) ou um texto solto (com onde). O nome de
 * um arquivo é um texto solto que aponta para ele (nomeDe).
 * @typedef {{ bytes: Buffer, caminho?: string, onde?: string, objeto?: string, commit?: string, lista?: string, nomeDe?: Item, nomeComDado?: boolean }} Item
 * @typedef {{ tipo: string, item: Item, linha?: number }} Achado
 */

/** @param {string[]} args @param {string} [entrada] */
function git(args, entrada) {
  const { error, status, stdout } = spawnSync('git', args, {
    input: entrada,
    maxBuffer: Infinity,
    env: { ...process.env, GIT_NO_REPLACE_OBJECTS: '1' },
  });
  // Sem o texto do Git, que pode trazer nome de arquivo.
  if (error || status !== 0) throw new Falha(`o comando git ${args[0]} falhou`);
  return stdout;
}

/** @param {string[]} args */
const linhasDoGit = (args) => git(args).toString().split('\n').filter(Boolean);

/** @param {string[]} ids @returns {Map<string, { tipo: string, bytes: Buffer }>} */
function lerObjetos(ids) {
  const unicos = [...new Set(ids)];
  const saida = git(['cat-file', '--batch'], unicos.map((id) => `${id}\n`).join(''));
  const objetos = new Map();
  let posicao = 0;
  for (const id of unicos) {
    const fim = saida.indexOf('\n', posicao);
    const [, tipo, tamanho] = saida.toString('utf8', posicao, fim).split(' ');
    if (!tipo || !tamanho) throw new Falha('falta um objeto do Git; o clone está incompleto');
    objetos.set(id, { tipo, bytes: saida.subarray(fim + 1, fim + 1 + Number(tamanho)) });
    posicao = fim + 1 + Number(tamanho) + 1;
  }
  return objetos;
}

/** @param {Omit<Item, 'bytes'>[]} arquivos @returns {Item[]} */
function comConteudo(arquivos) {
  const objetos = lerObjetos(arquivos.map(({ objeto = '' }) => objeto));
  return arquivos.map((arquivo) => ({
    ...arquivo,
    bytes: objetos.get(arquivo.objeto ?? '')?.bytes ?? Buffer.alloc(0),
  }));
}

/** Os arquivos versionados, como estão no índice, e os mudados no disco. @returns {Item[]} */
function arquivosAtuais() {
  const noIndice = git(['ls-files', '--stage', '-z'])
    .toString()
    .split('\0')
    .filter((registro) => registro && !registro.startsWith(SUBMODULO))
    .map((registro) => {
      const tab = registro.indexOf('\t');
      return { caminho: registro.slice(tab + 1), objeto: registro.slice(0, tab).split(' ')[1] };
    });
  if (noIndice.length === 0) throw new Falha('nenhum arquivo versionado para conferir');
  const mudados = git(['ls-files', '--modified', '-z'])
    .toString()
    .split('\0')
    .filter((caminho) => caminho && lstatSync(caminho, { throwIfNoEntry: false }))
    .filter((caminho) => !lstatSync(caminho).isDirectory())
    .map((caminho) => ({
      caminho,
      bytes: lstatSync(caminho).isSymbolicLink()
        ? Buffer.from(readlinkSync(caminho))
        : readFileSync(caminho),
    }));
  return [...comConteudo(noIndice), ...mudados];
}

/**
 * A mensagem e quem assina um commit ou uma tag.
 * @param {string} commit @param {Buffer} bytes @param {'do commit' | 'da tag'} [de]
 */
function cabecalho(commit, bytes, de = 'do commit') {
  const texto = bytes.toString('utf8');
  const fim = texto.indexOf('\n\n');
  const pessoas = [
    // Com um espaço na frente: quem assinou uma tag juntada por merge.
    ...texto.slice(0, fim).matchAll(/^ ?(author|committer|tagger) (.*)<(.*)>[^>]*$/gm),
  ].map(([, papel, nome = '', email = '']) => ({
    item: {
      commit,
      onde: `${papel === 'committer' ? papel : 'autor'} ${de}`,
      bytes: Buffer.from(nome),
    },
    email,
  }));
  if (pessoas.length === 0) throw new Falha('não deu para ler quem assina um commit');
  return {
    itens: [
      { commit, onde: `mensagem ${de}`, bytes: Buffer.from(texto.slice(fim + 2)) },
      ...pessoas.map(({ item }) => item),
    ],
    /** @type {Achado[]} */
    achados: pessoas
      .filter(({ email }) => !emailDeAutorAceito(email))
      .map(({ item }) => ({ tipo: 'e-mail fora do noreply do GitHub', item })),
  };
}

/**
 * Cada commit do intervalo: a mensagem, quem assina e todo arquivo que ele pôs ou mudou.
 * @param {string[]} intervalo argumentos do git rev-list
 */
function commitsDe(intervalo) {
  const ids = linhasDoGit(['rev-list', ...intervalo]);
  const cabecalhos = [...lerObjetos(ids)].map(([id, { bytes }]) => cabecalho(id, bytes));

  // -c: num merge, só o que ficou diferente de todos os pais. O resto já está nos pais.
  // https://git-scm.com/docs/git-diff-tree#_diff_format_for_merges
  const campos = git(
    ['diff-tree', '--stdin', '--root', '-r', '-c', '--no-renames', '--raw', '--no-abbrev', '-z'],
    ids.map((id) => `${id}\n`).join(''),
  )
    .toString()
    .split('\0');
  /** @type {Omit<Item, 'bytes'>[]} */
  const arquivos = [];
  let commit = '';
  for (let i = 0; i < campos.length; i += 1) {
    const campo = (campos[i] ?? '').trim();
    if (!campo.startsWith(':')) {
      if (campo) commit = campo;
      continue;
    }
    // ":" por pai, os modos (pais e resultado), os objetos (idem), a situação e, no próximo campo, o caminho.
    const pais = campo.lastIndexOf(':') + 1;
    const partes = campo.slice(pais).split(' ');
    const modo = partes[pais];
    const objeto = partes[2 * pais + 1];
    i += 1;
    const apagado = modo === '000000';
    if (!apagado && modo !== SUBMODULO) arquivos.push({ caminho: campos[i], objeto, commit });
  }
  return {
    total: ids.length,
    itens: [...cabecalhos.flatMap(({ itens }) => itens), ...comConteudo(arquivos)],
    achados: cabecalhos.flatMap(({ achados }) => achados),
  };
}

function conferirTudo() {
  const base = process.env.BASE_DOS_COMMITS || 'origin/main';
  // O --verify falha se a base não existir, em vez de conferir menos do que devia.
  const [inicio = ''] = linhasDoGit(['rev-parse', '--verify', `${base}^{commit}`]);
  const lista = existsSync(LISTA) ? readFileSync(LISTA, 'utf8') : '';
  const arquivos = arquivosAtuais();
  const { total, itens, achados } = commitsDe(['HEAD', '--not', inicio]);
  /** @type {Item[]} */
  const todos = [...arquivos, ...itens];
  return {
    itens: todos.map((item) => ({ ...item, lista })),
    achados,
    escopo: `${arquivos.length} arquivo(s) e ${total} commit(s) fora da main`,
  };
}

/**
 * As linhas que o Git manda ao gancho: https://git-scm.com/docs/githooks#_pre_push
 * @param {string} remoto @param {string} entrada
 */
function conferirEnvio(remoto, entrada) {
  /** @type {Item[]} */
  const todos = [];
  /** @type {Achado[]} */
  const achados = [];
  // A mesma base do CI, a main do remoto. Só com o que falta enviar, o gancho aprovaria um envio
  // que o CI recusa depois, já público: a lista da ponta vale para a branch inteira.
  const [main] = linhasDoGit([
    'for-each-ref',
    '--format=%(refname)',
    `refs/remotes/${remoto}/main`,
  ]);
  const base = main ?? `--remotes=${remoto}`;
  let commits = 0;
  for (const linha of entrada.split('\n').filter(Boolean)) {
    const [, enviado = '', refRemota = ''] = linha.split(' ');
    if (/^0*$/.test(enviado)) continue; // apaga a branch remota: nada sai daqui
    todos.push({ onde: 'nome da branch ou tag', bytes: Buffer.from(refRemota) });

    let alvo = enviado;
    for (;;) {
      const objeto = lerObjetos([alvo]).get(alvo);
      if (objeto?.tipo === 'commit') break;
      if (objeto?.tipo !== 'tag') throw new Falha('só dá para conferir o envio de commit e de tag');
      const tag = cabecalho(alvo, objeto.bytes, 'da tag');
      todos.push(...tag.itens);
      achados.push(...tag.achados);
      alvo = /^object (\w+)/.exec(objeto.bytes.toString('latin1'))?.[1] ?? '';
    }

    const [naPonta] = git(['ls-tree', '-z', alvo, '--', LISTA]).toString().split('\t');
    const idDaLista = naPonta?.split(' ')[2];
    const lista = idDaLista ? lerObjetos([idDaLista]).get(idDaLista)?.bytes.toString() : '';
    const daBranch = commitsDe([alvo, '--not', base]);
    commits += daBranch.total;
    todos.push(...daBranch.itens.map((item) => ({ ...item, lista })));
    achados.push(...daBranch.achados);
  }
  return { itens: todos, achados, escopo: `${commits} commit(s) do envio` };
}

/**
 * Um arquivo de privado/, desta pasta ou, numa worktree, da pasta principal.
 * @param {string} arquivo
 */
function lerPrivado(arquivo) {
  const [comum = ''] = linhasDoGit(['rev-parse', '--path-format=absolute', '--git-common-dir']);
  const caminho = [arquivo, join(comum, '..', arquivo)].find((candidato) => existsSync(candidato));
  return caminho === undefined ? undefined : readFileSync(caminho, 'utf8');
}

/** Os termos da lista privada. */
function termosPrivados() {
  const conteudo = lerPrivado(TERMOS);
  const termos = lerTermos(conteudo ?? '');
  if (termos.length === 0)
    console.warn(
      `Aviso: ${TERMOS} ${conteudo === undefined ? 'não existe' : 'está vazio'}; os termos que não se citam não foram conferidos.`,
    );
  return termos;
}

/** O número de verdade. Sem o arquivo, como no CI, vale só a regra geral de telefone. */
function numerosPrivados() {
  const conteudo = lerPrivado(WHATSAPP);
  const numeros = lerNumeros(conteudo ?? '');
  if (conteudo !== undefined && numeros.length === 0)
    console.warn(`Aviso: ${WHATSAPP} não tem um número; ele não foi procurado.`);
  return numeros;
}

/** @param {Item} item */
const idCurto = ({ objeto }) => (objeto ? `objeto ${objeto.slice(0, 12)}` : 'mudado no disco');

/**
 * O nome do arquivo também é público e também pode trazer o dado: vira um texto a conferir.
 * @param {Item[]} itens @returns {Item[]}
 */
function comNomes(itens) {
  return itens.flatMap((item) => {
    if (item.caminho === undefined) return [item];
    const { caminho, commit } = item;
    const onde = `nome do arquivo, ${idCurto(item)}`;
    return [item, { bytes: Buffer.from(caminho), onde, commit, nomeDe: item }];
  });
}

/** @param {Item[]} itens @param {RegExp[]} termos @param {RegExp[]} numeros @returns {Achado[]} */
function acharNosItens(itens, termos, numeros) {
  const textos = itens.map(({ bytes, caminho }) => ({ texto: textoDe(bytes), caminho }));
  const achados = itens.flatMap((item, indice) => {
    const { bytes, caminho, lista = '' } = item;
    /** @type {Achado[]} */
    const doItem = acharNoTexto(textos[indice]?.texto ?? '', termos, numeros, caminho).map(
      (achado) => ({ ...achado, item }),
    );
    if (caminho === undefined) return doItem;
    if (caminho.split('/').some((parte) => parte.toLowerCase() === 'privado'))
      doItem.push({ tipo: 'arquivo da pasta privado/', item });
    if (ehBinario(caminho, bytes))
      doItem.push(...conferirBinario(caminho, bytes, lista).map((tipo) => ({ tipo, item })));
    return doItem;
  });
  for (const { indice, regra, linha } of acharChaves(textos)) {
    const item = itens[indice];
    if (item) achados.push({ tipo: `chave (${regra})`, item, linha });
  }
  for (const { item } of achados) if (item.nomeDe) item.nomeDe.nomeComDado = true;
  return achados;
}

/** @param {Achado} achado */
function descrever({ tipo, item, linha }) {
  const { bytes, caminho, commit, onde, nomeComDado, nomeDe } = item;
  const nome = nomeComDado ? `[nome omitido, ${idCurto(item)}]` : caminho?.replace(/\p{Cc}/gu, '?');
  // Num binário ou num nome, a linha não quer dizer nada.
  const comLinha = linha && !nomeDe && !bytes.includes(0) ? `:${linha}` : '';
  return `  ${tipo} em ${nome ?? onde}${comLinha}${commit ? ` (commit ${commit.slice(0, 7)})` : ''}`;
}

/** O que fazer, conforme o que o relato traz. @type {[RegExp, string][]} */
const DICAS = [
  [
    /^ {2}(?:telefone|preço) em /m,
    'Telefone ou preço: se for alarme falso, corrija a regra com um teste; não use --no-verify.',
  ],
  [
    /\(commit /,
    'Com "(commit ...)", o dado está no histórico: apagar num commit novo não basta. Ainda não enviado: refaça o commit. Já enviado: pare e avise a Lead; uma chave se troca primeiro.',
  ],
  [
    /binário fora da lista/,
    `Binário novo: abra, confira o que mostra e rode shasum -a 256 <arquivo> >> ${LISTA}`,
  ],
  [
    /binário diferente do da lista/,
    `Binário trocado: em ${LISTA}, acrescente a linha nova e mantenha a antiga até o merge, porque o commit antigo também é conferido.`,
  ],
  [/metadados no binário/, 'Metadados: exporte de novo sem metadados e atualize a lista.'],
  [
    /chave \(generic-api-key\)/,
    'chave (generic-api-key): um identificador com números pode ser alarme falso: renomeie-o. Se for chave de verdade, troque-a.',
  ],
];

async function conferir() {
  const [modo, remoto = ''] = process.argv.slice(2);
  process.chdir(linhasDoGit(['rev-parse', '--show-toplevel'])[0] ?? '.');
  if (linhasDoGit(['rev-parse', '--is-shallow-repository'])[0] !== 'false')
    throw new Falha('o clone é raso e esconde commits; no CI, use fetch-depth: 0');

  if (modo === 'pre-push' && !remoto) throw new Falha('o gancho não recebeu o nome do remoto');
  const { itens, achados, escopo } =
    modo === 'pre-push' ? conferirEnvio(remoto, readFileSync(0, 'utf8')) : conferirTudo();
  if (itens.length === 0) return 0; // o envio só apaga branches do remoto
  await instalarGitleaks();
  const encontrados = acharNosItens(comNomes(itens), termosPrivados(), numerosPrivados());
  const linhas = [...achados, ...encontrados].map(descrever);
  if (linhas.length === 0) {
    console.log(`Dados privados: nada acusado em ${escopo}.`);
    return 0;
  }
  console.error(`Dados privados: recusado. Conferidos ${escopo}; o dado não é repetido aqui.`);
  const relato = [...new Set(linhas)].join('\n');
  console.error(relato);
  console.error(
    ['', ...DICAS.filter(([sinal]) => sinal.test(relato)).map(([, dica]) => dica)].join('\n'),
  );
  return 1;
}

try {
  process.exitCode = await conferir();
} catch (erro) {
  // De um erro que não é nosso, só o nome: a mensagem pode trazer conteúdo.
  const motivo =
    erro instanceof Falha ? erro.message : `erro inesperado (${/** @type {Error} */ (erro).name})`;
  console.error(`Dados privados: não deu para conferir: ${motivo}.`);
  process.exitCode = 2;
}
