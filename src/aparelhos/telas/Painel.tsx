import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Indicadores, Menu } from '../pecas';
import { TEXTOS } from './painel.textos';
import './painel.css';

type Textos = (typeof TEXTOS)[Idioma];

const VENDAS_POR_DIA = [1240, 1610, 1480, 1890, 1720, 2980, 1560];
const MAIOR_VENDA = Math.max(...VENDAS_POR_DIA);

/** O valor no alto do gráfico. As linhas dividem essa altura em quatro partes iguais. */
const ALTO_DA_ESCALA = 3600;

/** A coluna de um dia no gráfico de 760 × 404, com os cantos redondos e a base em y = 370. */
function desenharColuna(vendas: number, dia: number) {
  const altura = (vendas / ALTO_DA_ESCALA) * 370;
  const lados = altura - 16;
  return `M${70 + dia * 100} 362v${-lados}q0-8 8-8h38q8 0 8 8v${lados}q0 8-8 8h-38q-8 0-8-8z`;
}

function PorDia({ textos }: { textos: Textos }) {
  const { segunda, terca, quarta, quinta, sexta, sabado, domingo } = textos;
  return (
    <span className="tela-cartao tela-painel-dias">
      <span className="tela-painel-titulo">
        {textos.porDia}
        <span>{textos.semana}</span>
      </span>
      <span className="tela-painel-grafico">
        <svg viewBox="0 0 760 404">
          <path
            className="tela-painel-linhas"
            d="M44 92.5H760M44 185H760M44 277.5H760M44 370H760"
          />
          {VENDAS_POR_DIA.map((vendas, dia) => (
            <path
              key={dia}
              className={vendas === MAIOR_VENDA ? 'tela-painel-maior' : 'tela-painel-coluna'}
              d={desenharColuna(vendas, dia)}
            />
          ))}
        </svg>
        <span className="tela-painel-escala">
          <span>2700</span>
          <span>1800</span>
          <span>900</span>
          <span>0</span>
        </span>
        <span className="tela-painel-semana">
          {[segunda, terca, quarta, quinta, sexta, sabado, domingo].map((dia) => (
            <span key={dia}>{dia}</span>
          ))}
        </span>
        <span className="tela-painel-balao">{textos.maiorVenda}</span>
      </span>
    </span>
  );
}

/** Uma volta que começa no alto. Cada canal ocupa a parte dele, em centésimos. */
const VOLTA = 'M80 18a62 62 0 1 1 0 124a62 62 0 1 1 0-124';

function PorCanal({ textos }: { textos: Textos }) {
  const canais = [
    { nome: textos.loja, parte: 52, inicio: 0, cor: 'laranja' },
    { nome: textos.site, parte: 30, inicio: 52, cor: 'cobalto' },
    { nome: textos.telefone, parte: 18, inicio: 82, cor: 'mostarda' },
  ];
  return (
    <span className="tela-cartao tela-detalhe tela-painel-canais">
      <span className="tela-painel-titulo">{textos.porCanal}</span>
      <span className="tela-painel-rosca">
        <svg viewBox="0 0 160 160">
          {canais.map(({ nome, parte, inicio, cor }) => (
            <path
              key={nome}
              className={`tela-serie-${cor}`}
              d={VOLTA}
              pathLength="100"
              strokeDasharray={`${parte - 1.6} 100`}
              strokeDashoffset={-inicio}
            />
          ))}
        </svg>
        <b>86</b>
        <span>{textos.totalDePedidos}</span>
      </span>
      {canais.map(({ nome, parte, cor }) => (
        <span key={nome} className={`tela-painel-canal tela-serie-${cor}`}>
          <span>{nome}</span>
          <b>{parte}%</b>
        </span>
      ))}
    </span>
  );
}

/** Os números de venda da empresa em uma tela. */
export function Painel({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-painel">
        <Menu
          marca={{ nome: textos.empresa, icone: 'barras', cor: 'cobalto' }}
          itens={[
            { icone: 'casa', nome: textos.visaoGeral },
            { icone: 'barras', nome: textos.vendas },
            { icone: 'gente', nome: textos.clientes },
            { icone: 'caixa', nome: textos.produtos },
            { icone: 'hora', nome: textos.horarios },
            { icone: 'folha', nome: textos.relatorios },
            { icone: 'ajuste', nome: textos.ajustes },
          ]}
          atual={textos.vendas}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal tela-painel-principal">
          <Cabeca
            titulo={textos.titulo}
            apoio={textos.periodo}
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
            icone="baixa"
            acao={textos.baixar}
          />
          <Indicadores
            itens={[
              {
                nome: textos.totalVendido,
                valor: textos.valorVendido,
                apoio: textos.aMais,
                melhora: true,
                cor: 'verde',
                serie: VENDAS_POR_DIA,
              },
              {
                nome: textos.pedidos,
                valor: '86',
                apoio: textos.porDiaEmMedia,
                cor: 'cobalto',
                serie: [9, 12, 11, 13, 12, 18, 11],
              },
              {
                nome: textos.valorMedio,
                valor: textos.valorPorPedido,
                apoio: textos.estavel,
                cor: 'laranja',
                serie: [140, 150, 138, 146, 143, 149, 145],
              },
            ]}
          />
          <span className="tela-painel-graficos">
            <PorDia textos={textos} />
            <PorCanal textos={textos} />
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
