import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Etiqueta, Icone, Indicadores, Menu, Pessoa } from '../pecas';
import { TEXTOS } from './sistema.textos';
import './sistema.css';

type Textos = (typeof TEXTOS)[Idioma];

const listarPedidos = (textos: Textos) =>
  [
    {
      numero: '#1048',
      cliente: { nome: textos.marina, apoio: textos.primeiraCompra, cor: 'rosa' },
      itens: textos.cadeiras,
      valor: textos.valorDasCadeiras,
      situacao: { nome: textos.aprovado, cor: 'verde' },
      data: textos.dia12,
    },
    {
      numero: '#1047',
      cliente: { nome: textos.otavio, apoio: textos.clienteAntigo, cor: 'azul' },
      itens: textos.mesa,
      valor: textos.valorDaMesa,
      situacao: { nome: textos.emAnalise, cor: 'mostarda' },
      data: textos.dia12,
    },
    {
      numero: '#1046',
      cliente: { nome: textos.padaria, apoio: textos.primeiraCompra, cor: 'mostarda' },
      itens: textos.bancos,
      valor: textos.valorDosBancos,
      situacao: { nome: textos.emProducao, cor: 'cobalto' },
      data: textos.dia11,
    },
    {
      numero: '#1045',
      cliente: { nome: textos.julia, apoio: textos.clienteAntigo, cor: 'verde' },
      itens: textos.estante,
      valor: textos.valorDaEstante,
      situacao: { nome: textos.aprovado, cor: 'verde' },
      data: textos.dia11,
    },
    {
      numero: '#1044',
      cliente: { nome: textos.cafe, apoio: textos.primeiraCompra, cor: 'lilas' },
      itens: textos.mesasDeCanto,
      valor: textos.valorDasMesas,
      situacao: { nome: textos.entregue, cor: 'neutra' },
      data: textos.dia10,
    },
    {
      numero: '#1043',
      cliente: { nome: textos.rui, apoio: textos.clienteAntigo, cor: 'areia' },
      itens: textos.aparador,
      valor: textos.valorDoAparador,
      situacao: { nome: textos.entregue, cor: 'neutra' },
      data: textos.dia9,
    },
  ] as const;

function Pedidos({ textos }: { textos: Textos }) {
  return (
    <span className="tela-cartao tela-sistema-lista">
      <span className="tela-sistema-filtros">
        <b>{textos.todos}</b>
        <span>{textos.emAberto}</span>
        <span>{textos.prontos}</span>
        <span className="tela-detalhe">{textos.entregues}</span>
        <span className="tela-detalhe tela-sistema-filtrar">
          <Icone nome="filtro" />
          {textos.filtrar}
        </span>
      </span>
      <span className="tela-tabela tela-cortada">
        <span>
          <span>{textos.pedido}</span>
          <span>{textos.cliente}</span>
          <span className="tela-detalhe tela-sistema-itens">{textos.itens}</span>
          <span>{textos.valor}</span>
          <span>{textos.situacao}</span>
          <span className="tela-detalhe tela-sistema-data">{textos.data}</span>
          <span className="tela-detalhe tela-sistema-data" />
        </span>
        {listarPedidos(textos).map(({ numero, cliente, itens, valor, situacao, data }) => (
          <span key={numero}>
            <span>
              <b>{numero}</b>
            </span>
            <span>
              <Pessoa {...cliente} />
            </span>
            <span className="tela-detalhe tela-sistema-itens">{itens}</span>
            <span>
              <b>{valor}</b>
            </span>
            <span>
              <Etiqueta cor={situacao.cor}>{situacao.nome}</Etiqueta>
            </span>
            <span className="tela-detalhe tela-sistema-data">{data}</span>
            <span className="tela-detalhe tela-sistema-data">
              <Icone nome="pontos" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

interface PropsDoNotebook {
  idioma: Idioma;
  /** A classe com o lugar no quadro, para uma tela que mostra a do sistema ao lado de outra. */
  lugar?: string;
}

/** Só o notebook, sem o quadro. */
export function NotebookDoSistema({ idioma, lugar }: PropsDoNotebook) {
  const textos = TEXTOS[idioma];
  return (
    <Notebook lugar={lugar} className="tela-sistema">
      <Menu
        marca={{ nome: textos.empresa, icone: 'caixas', cor: 'laranja' }}
        itens={[
          { icone: 'casa', nome: textos.inicio },
          { icone: 'folha', nome: textos.pedidos, quantos: 12 },
          { icone: 'gente', nome: textos.clientes },
          { icone: 'caixa', nome: textos.estoque, quantos: 3 },
          { icone: 'barras', nome: textos.vendas },
          { icone: 'cartao', nome: textos.financeiro },
          { icone: 'ajuste', nome: textos.ajustes },
        ]}
        atual={textos.pedidos}
        usuario={{ nome: textos.usuario, papel: textos.papel }}
      />
      <span className="tela-principal tela-sistema-principal">
        <Cabeca
          titulo={textos.pedidos}
          apoio={textos.hoje}
          busca={{ texto: textos.buscar, atalho: textos.atalho }}
          acao={textos.novoPedido}
        />
        <Indicadores
          itens={[
            {
              nome: textos.emAberto,
              valor: '12',
              apoio: textos.novosHoje,
              melhora: true,
              cor: 'laranja',
              serie: [3, 5, 4, 6, 7, 6, 9],
            },
            {
              nome: textos.prontosParaEntrega,
              valor: '8',
              apoio: textos.saemHoje,
              cor: 'mostarda',
              serie: [4, 4, 5, 7, 6, 8, 8],
            },
            {
              nome: textos.entreguesNoMes,
              valor: '31',
              apoio: textos.aMais,
              melhora: true,
              cor: 'verde',
              serie: [2, 5, 9, 14, 19, 26, 31],
            },
          ]}
        />
        <Pedidos textos={textos} />
      </span>
    </Notebook>
  );
}

/** Os pedidos da empresa num lugar só. */
export function Sistema({ idioma }: { idioma: Idioma }) {
  return (
    <Quadro className="quadro-notebook">
      <NotebookDoSistema idioma={idioma} />
    </Quadro>
  );
}
