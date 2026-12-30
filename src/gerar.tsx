// Gera o HTML de cada página no build. Quem chama é o scripts/build.mjs, que grava em dist/.
// https://react.dev/reference/react-dom/static/prerenderToNodeStream
import { text } from 'node:stream/consumers';
import type { ReactNode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { LinkDaConversa, montarLink } from './conversa';
import { Inicio } from './paginas/Inicio';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Previa } from './previa';
import { ListaDaPagina, montarLista } from './secoes/trabalhos/da-pagina';
import { LISTA } from './secoes/trabalhos/lista.textos';
import { en } from './textos/en';
import { pt } from './textos/pt';
import type { Textos } from './textos/tipos';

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
export interface Versao {
  producao: boolean;
  /** O endereço do site, sem a barra do fim. */
  site?: string | undefined;
  /** O número do WhatsApp, só com dígitos. Sem ele, a ação principal mostra um aviso. */
  whatsapp?: string | undefined;
}

/**
 * As marcas que só os buscadores leem e que mudam com a versão. O React as leva ao <head>.
 * Ficam só no HTML pronto: o navegador não sabe qual é a versão. O React pula o que encontra a
 * mais no <head> enquanto a hidratação não falhar; se ela falhar e ele refizer o documento, as
 * marcas podem sumir. O tests/tela/marcas.spec.ts confere as duas páginas.
 * https://react.dev/blog/2024/12/05/react-19#compatibility-with-third-party-scripts-and-extensions
 */
function MarcasDaVersao({ producao, site = '' }: Versao) {
  return (
    <>
      {!producao && <meta name="robots" content="noindex" />}
      <link rel="alternate" hrefLang="pt-BR" href={`${site}/`} />
      <link rel="alternate" hrefLang="en" href={`${site}/en/`} />
    </>
  );
}

/** R-16: a página de 404 nunca aparece nos buscadores, nem tem versão em outro idioma. */
const MARCAS_DA_404 = <meta name="robots" content="noindex" />;

async function gerarHtml(
  pagina: ReactNode,
  script: string,
  { comuns = [], estilo }: Arquivos,
  marcas: ReactNode,
): Promise<string> {
  // Um erro dentro de um <Suspense> não derruba a geração: o React só avisa aqui e deixa o
  // substituto no lugar. O build tem de falhar.
  const erros: unknown[] = [];
  const { prelude } = await prerenderToNodeStream(
    <>
      {pagina}
      {marcas}
      {/* Com precedence, o React o leva ao <head> e o mantém se refizer o documento.
          https://react.dev/reference/react-dom/components/link#special-rendering-behavior */}
      <link rel="stylesheet" href={estilo} precedence="default" />
      {comuns.map((href) => (
        <link key={href} rel="modulepreload" href={href} />
      ))}
    </>,
    {
      bootstrapModules: [script],
      // Acima deste tamanho, o React muda os <Suspense> de lugar com scripts em linha, que a
      // política de conteúdo bloqueia. O HTML sai inteiro no lugar (processo/decisoes/).
      progressiveChunkSize: Infinity,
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
  const { whatsapp, producao } = versao;
  const comLink = (Pagina: typeof Inicio, textos: Textos) => (
    <LinkDaConversa value={whatsapp ? montarLink(whatsapp, textos.mensagem) : undefined}>
      <Previa value={!producao}>
        <ListaDaPagina value={montarLista(LISTA, textos.lang, !producao)}>
          <Pagina textos={textos} />
        </ListaDaPagina>
      </Previa>
    </LinkDaConversa>
  );
  const marcas = <MarcasDaVersao {...versao} />;
  const { pt: scriptPt, en: scriptEn } = arquivos;
  return new Map([
    ['index.html', await gerarHtml(comLink(Inicio, pt), scriptPt, arquivos, marcas)],
    ['en/index.html', await gerarHtml(comLink(Inicio, en), scriptEn, arquivos, marcas)],
    ['404.html', await gerarHtml(comLink(NaoEncontrada, pt), scriptPt, arquivos, MARCAS_DA_404)],
    ['en/404.html', await gerarHtml(comLink(NaoEncontrada, en), scriptEn, arquivos, MARCAS_DA_404)],
  ]);
}
