// Gera o HTML de cada página no build. Quem chama é o scripts/build.mjs, que grava em dist/.
// https://react.dev/reference/react-dom/static/prerenderToNodeStream
import { text } from 'node:stream/consumers';
import { prerenderToNodeStream } from 'react-dom/static';
import { Inicio } from './paginas/Inicio';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { en } from './textos/en';
import { pt } from './textos/pt';
import type { Textos } from './textos/tipos';

// O build lê daqui a ação do botão: ele só enxerga o TypeScript depois de o Vite o converter.
export { ACAO } from './orcamento';

/** O endereço do que cada página carrega, com o hash que o Vite põe no nome. */
interface Arquivos {
  /** O script de cada idioma. */
  pt: string;
  en: string;
  /** O CSS do site inteiro. */
  estilo: string;
  /** O que os dois importam. O navegador só os descobriria depois de ler o script. */
  comuns?: string[];
}

/** O que o scripts/ambiente.mjs decidiu sobre esta versão. */
interface Versao {
  producao: boolean;
  /** O endereço do site, sem a barra do fim. */
  site?: string | undefined;
  /** R-16: a página de 404 nunca aparece nos buscadores, nem tem versão em outro idioma. */
  naoEncontrada?: boolean;
}

/**
 * As marcas que só os buscadores leem e que mudam com a versão. O React as leva ao <head>.
 * Ficam só no HTML pronto: o navegador não sabe qual é a versão. O React pula o que encontra a
 * mais no <head> enquanto a hidratação não falhar; se ela falhar e ele refizer o documento, as
 * marcas podem sumir. O tests/tela/marcas.spec.ts confere as duas páginas.
 * https://react.dev/blog/2024/12/05/react-19#compatibility-with-third-party-scripts-and-extensions
 */
function MarcasDaVersao({ producao, site = '', naoEncontrada = false }: Versao) {
  if (naoEncontrada) return <meta name="robots" content="noindex" />;
  return (
    <>
      {!producao && <meta name="robots" content="noindex" />}
      <link rel="alternate" hrefLang="pt-BR" href={`${site}/`} />
      <link rel="alternate" hrefLang="en" href={`${site}/en/`} />
    </>
  );
}

async function gerarHtml(
  Pagina: typeof Inicio,
  textos: Textos,
  script: string,
  { comuns = [], estilo }: Arquivos,
  versao: Versao,
): Promise<string> {
  // Um erro dentro de um <Suspense> não derruba a geração: o React só avisa aqui e deixa o
  // substituto no lugar. O build tem de falhar.
  const erros: unknown[] = [];
  const { prelude } = await prerenderToNodeStream(
    <>
      <Pagina textos={textos} />
      <MarcasDaVersao {...versao} />
      {/* Com precedence, o React o leva ao <head> e o mantém se refizer o documento.
          https://react.dev/reference/react-dom/components/link#special-rendering-behavior */}
      <link rel="stylesheet" href={estilo} precedence="default" />
      {comuns.map((href) => (
        <link key={href} rel="modulepreload" href={href} />
      ))}
    </>,
    {
      bootstrapModules: [script],
      onError: (erro) => {
        erros.push(erro);
      },
    },
  );
  const html = await text(prelude);
  if (erros.length > 0) throw erros[0];
  return html;
}

/** O HTML de cada página, pelo caminho do arquivo dentro de dist/. Sem versão, sai a de prévia. */
export async function gerarPaginas(
  arquivos: Arquivos,
  versao: Versao = { producao: false },
): Promise<Map<string, string>> {
  const da404 = { ...versao, naoEncontrada: true };
  return new Map([
    ['index.html', await gerarHtml(Inicio, pt, arquivos.pt, arquivos, versao)],
    ['en/index.html', await gerarHtml(Inicio, en, arquivos.en, arquivos, versao)],
    ['404.html', await gerarHtml(NaoEncontrada, pt, arquivos.pt, arquivos, da404)],
    ['en/404.html', await gerarHtml(NaoEncontrada, en, arquivos.en, arquivos, da404)],
  ]);
}
