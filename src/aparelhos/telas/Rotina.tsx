import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { AcaoDoCelular, BarraDoCelular, ListaDoDia, TituloDoCelular } from '../pecas';
import { TEXTOS } from './rotina.textos';
import './rotina.css';

/** A lista de abertura da loja, conferida no celular. */
export function Rotina({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular className="tela-rotina">
        <BarraDoCelular />
        <TituloDoCelular titulo={textos.titulo} apoio={textos.data} />
        <span className="tela-rotina-andamento">
          <span />
          <b>{textos.andamento}</b>
        </span>
        <ListaDoDia
          itens={[
            { nome: textos.luzes, apoio: textos.luzesFeito, estado: 'feito' },
            { nome: textos.caixa, apoio: textos.caixaFeito, estado: 'feito' },
            { nome: textos.vitrine, apoio: textos.vitrineFeito, estado: 'feito' },
            { nome: textos.pedidos, apoio: textos.pedidosFeito, estado: 'feito' },
            { nome: textos.plantas, apoio: '7:55', estado: 'feito' },
            { nome: textos.entrada, apoio: textos.entradaDica, estado: 'atual' },
            { nome: textos.porta, apoio: textos.portaHora, estado: 'espera' },
          ]}
        />
        <AcaoDoCelular icone="camera">{textos.foto}</AcaoDoCelular>
      </Celular>
    </Quadro>
  );
}
