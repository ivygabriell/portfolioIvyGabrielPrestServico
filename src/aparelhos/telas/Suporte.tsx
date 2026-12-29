import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Etiqueta, Menu, Selo } from '../pecas';
import { TEXTOS } from './suporte.textos';
import './suporte.css';

type Textos = (typeof TEXTOS)[Idioma];

/** Os 48 dias do gráfico. Só um teve um problema. */
const DIAS_NO_AR = Array.from({ length: 48 }, (_, dia) => (dia === 37 ? 'alerta' : 'bom'));

const HOJE = 12;
const COM_CUIDADO = [5, 8, HOJE, 19, 26];
const RESERVADO = 22;
/** Janeiro começa numa quinta-feira. */
const VAZIOS_ANTES_DO_DIA_1 = 4;

function classeDoDia(dia: number) {
  if (dia === HOJE) return 'tela-suporte-hoje';
  if (dia === RESERVADO || COM_CUIDADO.includes(dia)) return 'tela-suporte-reservado';
  return undefined;
}

function Calendario({ textos }: { textos: Textos }) {
  return (
    <span className="tela-detalhe tela-cartao tela-suporte-bloco tela-suporte-agenda">
      <b className="tela-suporte-titulo">{textos.agenda}</b>
      <span className="tela-suporte-calendario">
        {textos.dias.map((dia, i) => (
          <small key={i}>{dia}</small>
        ))}
        {Array.from({ length: VAZIOS_ANTES_DO_DIA_1 }, (_, i) => (
          <span key={i} />
        ))}
        {Array.from({ length: 31 }, (_, i) => i + 1).map((dia) => (
          <span className={classeDoDia(dia)} key={dia}>
            {dia}
            {COM_CUIDADO.includes(dia) && <span className="tela-suporte-ponto" />}
          </span>
        ))}
      </span>
    </span>
  );
}

function OQueFoiFeito({ textos }: { textos: Textos }) {
  const itens = [
    {
      nome: textos.copia,
      quando: textos.quandoCopiou,
      icone: 'caixa',
      cor: 'cobalto',
      situacao: textos.salva,
    },
    {
      nome: textos.atualizacao,
      quando: textos.quandoAtualizou,
      icone: 'recarregar',
      cor: 'mostarda',
      situacao: textos.feita,
    },
    {
      nome: textos.pedido,
      quando: textos.quandoRespondeu,
      icone: 'fala',
      cor: 'laranja',
      situacao: textos.resolvido,
    },
    {
      nome: textos.relatorio,
      quando: textos.quandoSai,
      icone: 'barras',
      cor: 'verde',
      situacao: textos.agendado,
    },
  ] as const;
  return (
    <span className="tela-cortada tela-cartao tela-suporte-bloco">
      <b className="tela-suporte-titulo">{textos.feito}</b>
      {itens.map(({ nome, quando, icone, cor, situacao }) => (
        <span className="tela-suporte-item" key={nome}>
          <Selo icone={icone} cor={cor} />
          <span>
            <b>{nome}</b>
            <small>{quando}</small>
          </span>
          <Etiqueta cor={situacao === textos.agendado ? 'mostarda' : 'verde'}>{situacao}</Etiqueta>
        </span>
      ))}
    </span>
  );
}

/** O mês do plano de suporte: o sistema no ar e o que foi feito. */
export function Suporte({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-suporte">
        <Menu
          marca={{ nome: textos.marca, icone: 'escudo', cor: 'verde' }}
          itens={[
            { nome: textos.visaoGeral, icone: 'casa' },
            { nome: textos.pedidos, icone: 'fala', quantos: 1 },
            { nome: textos.copias, icone: 'hora' },
            { nome: textos.uso, icone: 'barras' },
            { nome: textos.relatorios, icone: 'folha' },
          ]}
          atual={textos.visaoGeral}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal">
          <Cabeca
            titulo={textos.mes}
            apoio={textos.plano}
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
            acao={textos.pedirAjuda}
            icone="fala"
          />
          <span className="tela-cartao tela-suporte-no-ar">
            <Selo icone="ok" cor="verde" />
            <span>
              <b>{textos.noAr}</b>
              <small>{textos.conferido}</small>
            </span>
            <span className="tela-detalhe tela-suporte-dias">
              <span className="tela-suporte-barras">
                {DIAS_NO_AR.map((dia, i) => (
                  <span className={`tela-suporte-${dia}`} key={i} />
                ))}
              </span>
              <small>{textos.ultimosDias}</small>
            </span>
            <b className="tela-detalhe tela-suporte-funcionando">{textos.funcionando}</b>
          </span>
          <span className="tela-suporte-colunas">
            <Calendario textos={textos} />
            <OQueFoiFeito textos={textos} />
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
