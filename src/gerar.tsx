// Gera o HTML de cada página no build. Quem chama é o scripts/build.mjs, que grava em dist/.
// https://react.dev/reference/react-dom/static/prerenderToNodeStream
import { text } from 'node:stream/consumers';
import { prerenderToNodeStream } from 'react-dom/static';
import { Inicio } from './paginas/Inicio';
import { en } from './textos/en';
import { pt } from './textos/pt';
import type { Textos } from './textos/tipos';

/** O endereço do script de cada idioma, com o hash que o Vite põe no nome. */
interface Scripts {
  pt: string;
  en: string;
}

async function gerarHtml(textos: Textos, script: string): Promise<string> {
  // Um erro dentro de um <Suspense> não derruba a geração: o React só avisa aqui e deixa o
  // substituto no lugar. O build tem de falhar.
  const erros: unknown[] = [];
  const { prelude } = await prerenderToNodeStream(<Inicio textos={textos} />, {
    bootstrapModules: [script],
    onError: (erro) => {
      erros.push(erro);
    },
  });
  const html = await text(prelude);
  if (erros.length > 0) throw erros[0];
  return html;
}

/** O HTML de cada página, pelo caminho do arquivo dentro de dist/. */
export async function gerarPaginas(scripts: Scripts): Promise<Map<string, string>> {
  return new Map([
    ['index.html', await gerarHtml(pt, scripts.pt)],
    ['en/index.html', await gerarHtml(en, scripts.en)],
  ]);
}
