import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Indicadores, Menu } from '../pecas';
import { TEXTOS } from './producao.textos';
import './producao.css';

const LINHA = 'M60 268L160 240L260 214L360 178L460 160L560 112L660 78L730 63';

/** As peças feitas até cada hora, contra a meta. */
function Grafico({ horas }: { horas: string[] }) {
  return (
    <span className="tela-producao-grafico">
      <span className="tela-producao-pecas">
        <span>480</span>
        <span>360</span>
        <span>240</span>
        <span>120</span>
        <span>0</span>
      </span>
      <svg viewBox="44 26 716 264">
        <path
          className="tela-producao-grade"
          d="M44 26H760M44 92H760M44 158H760M44 224H760M44 290H760"
        />
        <path className="tela-producao-meta" d="M44 42H760" />
        <path className="tela-producao-area" d={`${LINHA}V290H60Z`} />
        <path className="tela-producao-linha" d={LINHA} />
        <path className="tela-producao-agora" d="M721 63a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z" />
      </svg>
      <span className="tela-producao-horas">
        {horas.map((hora) => (
          <span key={hora}>{hora}</span>
        ))}
      </span>
    </span>
  );
}

interface PropsDaEtapa {
  nome: string;
  apoio: string;
  /** Quanto da etapa está pronto, de 0 a 100. */
  parte: number;
  cor: 'laranja' | 'mostarda' | 'verde';
}

function Etapa({ nome, apoio, parte, cor }: PropsDaEtapa) {
  return (
    <span className="tela-producao-etapa">
      <span>
        <b>{nome}</b>
        <small>{apoio}</small>
      </span>
      <b className="tela-producao-parte">{`${parte}%`}</b>
      <svg className={`tela-producao-${cor}`} viewBox="0 0 100 1" preserveAspectRatio="none">
        <path d={`M0 0H${parte}V1H0Z`} />
      </svg>
    </span>
  );
}

/** O painel da fábrica: o que saiu hoje e quanto falta para a meta. */
export function Producao({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-producao">
        <Menu
          marca={{ nome: textos.marca, icone: 'caixa', cor: 'cobalto' }}
          itens={[
            { icone: 'casa', nome: textos.turno },
            { icone: 'barras', nome: textos.producao },
            { icone: 'hora', nome: textos.paradas, quantos: 1 },
            { icone: 'gente', nome: textos.equipe },
            { icone: 'folha', nome: textos.relatorios },
          ]}
          atual={textos.producao}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal">
          <Cabeca
            titulo={textos.titulo}
            apoio={textos.apoio}
            acao={textos.fechar}
            icone="folha"
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
          />
          <Indicadores
            itens={[
              {
                nome: textos.boas,
                valor: '406',
                apoio: textos.voltaram,
                cor: 'verde',
                serie: [380, 390, 398, 402, 405, 406],
              },
              {
                nome: textos.ritmo,
                valor: textos.porHora,
                apoio: textos.acima,
                melhora: true,
                cor: 'cobalto',
                serie: [48, 52, 51, 55, 57, 59],
              },
              {
                nome: textos.falta,
                valor: '38',
                apoio: textos.termina,
                cor: 'laranja',
                serie: [300, 240, 180, 120, 70, 38],
              },
            ]}
          />
          <span className="tela-producao-cartoes">
            <span className="tela-cartao">
              <span className="tela-subtitulo">
                {textos.pecas}
                <span className="tela-producao-selo-da-meta">{textos.meta}</span>
              </span>
              <Grafico
                horas={[
                  textos.h8,
                  textos.h9,
                  textos.h10,
                  textos.h11,
                  textos.h12,
                  textos.h13,
                  textos.h14,
                ]}
              />
            </span>
            <span className="tela-detalhe tela-cartao tela-producao-etapas">
              <span className="tela-subtitulo">{textos.porEtapa}</span>
              <Etapa nome={textos.corte} apoio={textos.semParada} parte={96} cor="verde" />
              <Etapa
                nome={textos.montagem}
                apoio={textos.quatroPessoas}
                parte={88}
                cor="mostarda"
              />
              <Etapa nome={textos.pintura} apoio={textos.cabineParada} parte={71} cor="laranja" />
              <Etapa nome={textos.embalagem} apoio={textos.emDia} parte={92} cor="verde" />
            </span>
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
