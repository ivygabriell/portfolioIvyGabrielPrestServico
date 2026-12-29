import type { Idioma } from '../../textos/tipos';
import { Celular, Notebook, Quadro } from '../molduras';
import { BarraDoCelular, Cabeca, Etiqueta, Icone, Indicadores, Pessoa } from '../pecas';
import { TEXTOS } from './integra.textos';
import './integra.css';

type Textos = (typeof TEXTOS)[Idioma];

const listarContas = (textos: Textos) =>
  [
    {
      cliente: { nome: textos.otavio, apoio: textos.mesa, cor: 'azul' },
      origem: textos.site,
      valor: textos.valorDaMesa,
    },
    {
      cliente: { nome: textos.padaria, apoio: textos.bancos, cor: 'mostarda' },
      origem: textos.loja,
      valor: textos.valorDosBancos,
    },
    {
      cliente: { nome: textos.julia, apoio: textos.estante, cor: 'verde' },
      origem: textos.site,
      valor: textos.valorDaEstante,
    },
  ] as const;

function ContasAReceber({ textos }: { textos: Textos }) {
  return (
    <span className="tela-cartao tela-tabela tela-cortada tela-integra-contas">
      <span>
        <span>{textos.cliente}</span>
        <span className="tela-detalhe tela-integra-origem">{textos.origem}</span>
        <span>{textos.valor}</span>
        <span>{textos.situacao}</span>
      </span>
      <span className="tela-integra-nova">
        <span>
          <Pessoa nome={textos.marina} apoio={textos.cadeiras} cor="rosa" />
        </span>
        <span className="tela-detalhe tela-integra-origem">
          <b>
            <Icone nome="fone" />
            {textos.celularDaLoja}
          </b>
        </span>
        <span>
          <b>{textos.valorDasCadeiras}</b>
        </span>
        <span>
          <Etiqueta cor="verde">{textos.lancadoAgora}</Etiqueta>
        </span>
      </span>
      {listarContas(textos).map(({ cliente, origem, valor }) => (
        <span key={cliente.nome}>
          <span>
            <Pessoa {...cliente} />
          </span>
          <span className="tela-detalhe tela-integra-origem">{origem}</span>
          <span>
            <b>{valor}</b>
          </span>
          <span>
            <Etiqueta cor="mostarda">{textos.aReceber}</Etiqueta>
          </span>
        </span>
      ))}
    </span>
  );
}

function Financeiro({ textos }: { textos: Textos }) {
  return (
    <Notebook lugar="notebook-integra" className="tela-integra">
      <span className="tela-principal tela-integra-principal">
        <Cabeca titulo={textos.aReceber} apoio={textos.mes} acao={textos.lancar} />
        <Indicadores
          itens={[
            {
              nome: textos.hoje,
              valor: textos.valorDeHoje,
              apoio: textos.vendasDeHoje,
              melhora: true,
              cor: 'verde',
              serie: [400, 700, 900, 1400, 1900, 2235],
            },
            {
              nome: textos.naSemana,
              valor: textos.valorDaSemana,
              apoio: textos.esperado,
              cor: 'cobalto',
              serie: [1, 2, 4, 5, 7, 9],
            },
            {
              nome: textos.atrasado,
              valor: textos.valorAtrasado,
              apoio: textos.umCliente,
              cor: 'laranja',
              serie: [4, 3, 3, 2, 2, 1],
            },
          ]}
        />
        <ContasAReceber textos={textos} />
      </span>
    </Notebook>
  );
}

function Venda({ textos }: { textos: Textos }) {
  const dados = [
    { nome: textos.cliente, valor: textos.marina },
    { nome: textos.itens, valor: textos.cadeiras },
    { nome: textos.pagamento, valor: textos.pix },
    { nome: textos.hora, valor: '9:41' },
  ];
  return (
    <Celular lugar="celular-integra">
      <BarraDoCelular />
      <span className="tela-integra-feita">
        <span className="tela-integra-certo">
          <Icone nome="ok" />
        </span>
        <b>{textos.valorDasCadeiras}</b>
        <span>{textos.vendaFeita}</span>
      </span>
      <span className="tela-cartao tela-integra-dados">
        {dados.map(({ nome, valor }) => (
          <span key={nome}>
            {nome}
            <b>{valor}</b>
          </span>
        ))}
      </span>
      <span className="tela-cartao tela-integra-aviso">
        <Icone nome="recarregar" />
        <span>
          <b>{textos.noFinanceiro}</b>
          <small>{textos.lancadoSozinho}</small>
        </span>
        <Etiqueta cor="verde">{textos.pronto}</Etiqueta>
      </span>
      <span className="tela-integra-acao">{textos.novaVenda}</span>
    </Celular>
  );
}

/** A venda feita no celular aparece sozinha no financeiro. */
export function Integra({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Financeiro textos={textos} />
      <Venda textos={textos} />
    </Quadro>
  );
}
