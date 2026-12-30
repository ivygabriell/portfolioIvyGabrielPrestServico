// R-02: confere o dist/ na hora de enviar o site e recusa o que não é a produção pronta. A trava do
// scripts/ambiente.mjs age no build, e npm run dev grava a prévia por cima da produção.
//   npm run check:envio
// Código 0: pode ser enviado. 1: não pode, com a lista do que falta. Ele só lê: não envia nada.
// R-01: nenhuma mensagem mostra o número, o endereço ou o conteúdo de um arquivo.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto } from '../src/fotos/medidas.mjs';
import { DDD } from './regras-de-dados-privados.mjs';

const SITE = 'dist';
/** As que os buscadores mostram. As de 404 têm noindex também na produção (R-16). */
const PAGINAS = ['index.html', 'en/index.html'];
const NAO_ENCONTRADAS = ['404.html', 'en/404.html'];
const CABECALHOS = '_headers';
const ENDERECO = /<link rel="alternate" hreflang="en" href="https:\/\/[^/"]+\/en\/"/i;
const WHATSAPP = new RegExp(`href="https://wa\\.me/55${DDD}\\d{8,9}\\?`);
const FOTOS = [FOTO_DO_TOPO, FOTO_DE_FRENTE].flatMap((medidas) =>
  medidas.larguras.map((largura) => arquivoDaFoto(medidas, largura)),
);

/**
 * O que não é arquivo do site, e os arquivos que são. Não entra em pasta oculta nem segue link.
 * @param {string} [pasta] Dentro do dist/.
 * @returns {{ arquivos: string[], problemas: string[] }}
 */
function percorrer(pasta = '') {
  const itens = readdirSync(join(SITE, pasta), { withFileTypes: true });
  const partes = itens
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .map((item) => {
      const caminho = pasta ? `${pasta}/${item.name}` : item.name;
      if (item.isSymbolicLink())
        return {
          arquivos: [],
          problemas: [`${caminho} é um link simbólico: ponha o arquivo no lugar.`],
        };
      if (item.name.startsWith('.'))
        return { arquivos: [], problemas: [`${caminho} é um arquivo oculto: apague-o.`] };
      return item.isDirectory() ? percorrer(caminho) : { arquivos: [caminho], problemas: [] };
    });
  return {
    arquivos: partes.flatMap(({ arquivos }) => arquivos),
    problemas: partes.flatMap(({ problemas }) => problemas),
  };
}

/** @param {string} pagina */
function conferirPagina(pagina) {
  const html = readFileSync(join(SITE, pagina), 'utf8');
  // A palavra em qualquer lugar: na dúvida, recusa.
  if (/noindex/i.test(html)) return [`${pagina} tem noindex: é a prévia, e não a produção.`];
  const problemas = [];
  if (!ENDERECO.test(html)) problemas.push(`${pagina} não tem o endereço do site.`);
  if (!WHATSAPP.test(html))
    problemas.push(`${pagina} não tem o link do WhatsApp com um número válido.`);
  return problemas;
}

/** @param {string} nome */
const igualAoDePublic = (nome) =>
  readFileSync(join(SITE, nome)).equals(readFileSync(join('public', nome)));

/** @param {string} nome */
const conferirCabecalhos = (nome) =>
  igualAoDePublic(nome)
    ? []
    : [`${nome} não é igual ao de public/: o site iria sem os cabeçalhos de segurança.`];

/** @param {string} foto */
function conferirFoto(foto) {
  if (lstatSync(join(SITE, foto)).size === 0) return [`${foto} está vazia.`];
  return igualAoDePublic(foto) ? [`${foto} é a silhueta, e não a foto.`] : [];
}

/** Tudo o que impede o envio. */
function procurarProblemas() {
  const pasta = lstatSync(SITE, { throwIfNoEntry: false });
  if (!pasta) return ['ele não existe: gere a produção antes.'];
  if (!pasta.isDirectory()) return ['ele não é uma pasta de verdade: gere a produção de novo.'];
  const { arquivos, problemas } = percorrer();
  /** @param {string[]} nomes @param {(nome: string) => string[]} conferir */
  const conferirCada = (nomes, conferir) =>
    nomes.flatMap((nome) =>
      arquivos.includes(nome) ? conferir(nome) : [`${nome} não existe como arquivo comum.`],
    );
  return [
    ...problemas,
    ...conferirCada(PAGINAS, conferirPagina),
    // Basta existirem: sem elas, um endereço errado abriria uma página em branco.
    ...conferirCada(NAO_ENCONTRADAS, () => []),
    ...conferirCada([CABECALHOS], conferirCabecalhos),
    ...conferirCada(FOTOS, conferirFoto),
  ];
}

const problemas = procurarProblemas();
if (problemas.length === 0) console.log('O dist/ é a produção pronta: pode ser enviado.');
else {
  console.error(['O dist/ não pode ser enviado:', ...problemas].join('\n- '));
  process.exitCode = 1;
}
