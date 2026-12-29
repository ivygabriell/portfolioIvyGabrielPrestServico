import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Etiqueta, Icone, Menu, Selo } from '../pecas';
import { TEXTOS } from './segue.textos';
import './segue.css';

type Textos = (typeof TEXTOS)[Idioma];

function Etapas({ textos }: { textos: Textos }) {
  const etapas = [
    {
      nome: textos.cadastro,
      apoio: textos.aproveitado,
      icone: 'gente',
      situacao: 'pronta',
    },
    {
      nome: textos.pedidos,
      apoio: textos.comAjustes,
      icone: 'caixa',
      situacao: 'pronta',
    },
    { nome: textos.pagamento, apoio: textos.parou, icone: 'cartao', situacao: 'em-obra' },
    { nome: textos.avisos, apoio: textos.faltaFazer, icone: 'sino', situacao: 'falta' },
    { nome: textos.relatorios, apoio: textos.faltaFazer, icone: 'barras', situacao: 'falta' },
  ] as const;
  const situacoes = {
    pronta: { texto: textos.pronto, cor: 'verde' },
    'em-obra': { texto: textos.emObra, cor: 'mostarda' },
    falta: { texto: textos.falta, cor: 'neutra' },
  } as const;
  return (
    <span className="tela-cortada tela-cartao tela-segue-etapas">
      {etapas.map(({ nome, apoio, icone, situacao }) => (
        <span className={`tela-segue-etapa tela-segue-${situacao}`} key={nome}>
          <Selo icone={icone} cor="verde" />
          <span>
            <b>{nome}</b>
            <small>{apoio}</small>
          </span>
          <Etiqueta cor={situacoes[situacao].cor}>{situacoes[situacao].texto}</Etiqueta>
        </span>
      ))}
    </span>
  );
}

const PALAVRAS_DA_LINGUAGEM = /^(import|from|export async function|const|await|if|return|})$/;
/** As linhas que a retomada escreveu, da 6 à 8. */
const LINHAS_NOVAS = [5, 6, 7];

function classeDoTrecho(trecho: string, nomeDaFuncao: string) {
  if (PALAVRAS_DA_LINGUAGEM.test(trecho)) return 'tela-segue-palavra';
  if (trecho.startsWith('"')) return 'tela-segue-texto';
  if (trecho === nomeDaFuncao) return 'tela-segue-funcao';
  return undefined;
}

function Codigo({ textos }: { textos: Textos }) {
  const [nomeDaFuncao = ''] = textos.arquivo.split('.');
  return (
    <span className="tela-detalhe tela-segue-codigo">
      <span className="tela-segue-arquivo">
        <span className="tela-segue-janela" />
        {textos.arquivo}
      </span>
      {textos.linhas.map((linha, i) => (
        <span
          className={`tela-segue-linha${LINHAS_NOVAS.includes(i) ? ' tela-segue-nova' : ''}`}
          key={i}
        >
          <span className="tela-segue-numero">{i + 1}</span>
          <span className={i > 3 && i < 9 ? 'tela-segue-recuo' : undefined}>
            {linha.map((trecho, j) => (
              <span className={classeDoTrecho(trecho, nomeDaFuncao)} key={j}>
                {trecho}
              </span>
            ))}
          </span>
        </span>
      ))}
      <span className="tela-segue-testes">
        <Icone nome="ok" />
        {textos.passaram}
      </span>
    </span>
  );
}

/** Um projeto parado que voltou a andar: o que se aproveitou e o que falta. */
export function Segue({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-segue">
        <Menu
          marca={{ nome: textos.marca, icone: 'codigo', cor: 'cobalto' }}
          itens={[
            { nome: textos.resumo, icone: 'casa' },
            { nome: textos.etapas, icone: 'folha', quantos: 5 },
            { nome: textos.codigo, icone: 'codigo' },
            { nome: textos.acessos, icone: 'gente' },
            { nome: textos.testes, icone: 'barras' },
          ]}
          atual={textos.etapas}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal">
          <Cabeca
            titulo={textos.etapas}
            apoio={textos.retomado}
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
            acao={textos.aprovar}
            icone="ok"
          />
          <span className="tela-cartao tela-segue-andamento">
            <b>{textos.quantoFalta}</b>
            <span className="tela-segue-barra" />
            <small>{textos.aproveitadas}</small>
          </span>
          <span className="tela-segue-colunas">
            <Etapas textos={textos} />
            <Codigo textos={textos} />
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
