import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Botao, Cabeca, Etiqueta, Icone, Menu } from '../pecas';
import { TEXTOS } from './oficina.textos';
import './oficina.css';

interface PropsDoCarro {
  carro: string;
  placa: string;
  servico: string;
  /** Só a inicial do dono aparece. */
  dono: string;
  corDoDono: 'azul' | 'mostarda' | 'rosa';
  hora: string;
  estado: string;
  corDoEstado: 'cobalto' | 'laranja' | 'mostarda' | 'neutra' | 'verde';
}

function Carro(props: PropsDoCarro) {
  return (
    <span className="tela-cartao tela-oficina-carro">
      <span className="tela-oficina-dados">
        <span>
          <b>{props.carro}</b>
          <small>{props.servico}</small>
        </span>
        <span className="tela-oficina-placa">{props.placa}</span>
      </span>
      <span className="tela-oficina-situacao">
        <span
          className={`tela-inicial tela-inicial-${props.corDoDono}`}
          data-inicial={props.dono}
        />
        <span>{props.hora}</span>
        <Etiqueta cor={props.corDoEstado}>{props.estado}</Etiqueta>
      </span>
    </span>
  );
}

/** O sistema da oficina: os carros no pátio, do que chegou ao que está pronto. */
export function Oficina({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const chegou: PropsDoCarro[] = [
    {
      carro: textos.hatchPrata,
      placa: textos.placaDoHatchPrata,
      servico: textos.freio,
      dono: 'M',
      corDoDono: 'rosa',
      hora: textos.entrou810,
      estado: textos.avaliar,
      corDoEstado: 'neutra',
    },
    {
      carro: textos.moto,
      placa: textos.placaDaMoto,
      servico: textos.oleo,
      dono: 'R',
      corDoDono: 'azul',
      hora: textos.entrou840,
      estado: textos.rapido,
      corDoEstado: 'cobalto',
    },
    {
      carro: textos.sedanCinza,
      placa: textos.placaDoSedanCinza,
      servico: textos.luz,
      dono: 'C',
      corDoDono: 'mostarda',
      hora: textos.entrou905,
      estado: textos.avaliar,
      corDoEstado: 'neutra',
    },
  ];
  const noElevador: PropsDoCarro[] = [
    {
      carro: textos.sedanPreto,
      placa: textos.placaDoSedanPreto,
      servico: textos.pastilhas,
      dono: 'O',
      corDoDono: 'rosa',
      hora: textos.ate14,
      estado: textos.emObra,
      corDoEstado: 'mostarda',
    },
    {
      carro: textos.picape,
      placa: textos.placaDaPicape,
      servico: textos.suspensao,
      dono: 'P',
      corDoDono: 'azul',
      hora: textos.ate17,
      estado: textos.faltaPeca,
      corDoEstado: 'laranja',
    },
  ];
  const pronto: PropsDoCarro[] = [
    {
      carro: textos.hatchBranco,
      placa: textos.placaDoHatchBranco,
      servico: textos.revisao,
      dono: 'J',
      corDoDono: 'rosa',
      hora: textos.avisado,
      estado: textos.entregar,
      corDoEstado: 'verde',
    },
    {
      carro: textos.furgao,
      placa: textos.placaDoFurgao,
      servico: textos.embreagem,
      dono: 'M',
      corDoDono: 'azul',
      hora: textos.busca11,
      estado: textos.entregar,
      corDoEstado: 'verde',
    },
  ];
  const colunas = [
    { nome: textos.chegou, carros: chegou },
    { nome: textos.noElevador, carros: noElevador },
    { nome: textos.pronto, carros: pronto },
  ];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-oficina">
        <Menu
          marca={{ nome: textos.marca, icone: 'chave', cor: 'mostarda' }}
          itens={[
            { icone: 'casa', nome: textos.patio },
            { icone: 'agenda', nome: textos.agenda, quantos: 6 },
            { icone: 'folha', nome: textos.ordens, quantos: 9 },
            { icone: 'caixa', nome: textos.pecas, quantos: 2 },
            { icone: 'gente', nome: textos.clientes },
            { icone: 'cartao', nome: textos.caixa },
          ]}
          atual={textos.patio}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal">
          <Cabeca
            titulo={textos.patio}
            apoio={textos.data}
            acao={textos.novaOrdem}
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
          />
          <span className="tela-oficina-patio">
            {colunas.map(({ nome, carros }, i) => (
              <span key={nome} className={i === 2 ? 'tela-detalhe' : 'tela-cortada'}>
                <span className="tela-subtitulo">
                  {nome}
                  <span className="tela-oficina-quantos">{carros.length}</span>
                </span>
                {carros.map((carro) => (
                  <Carro key={carro.placa} {...carro} />
                ))}
              </span>
            ))}
          </span>
          <span className="tela-detalhe tela-cartao tela-oficina-falta">
            <Icone nome="caixa" />
            <b>{textos.emFalta}</b>
            <span>{textos.pastilha}</span>
            <span className="tela-oficina-filtro">{textos.filtro}</span>
            <Botao>{textos.pedir}</Botao>
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
