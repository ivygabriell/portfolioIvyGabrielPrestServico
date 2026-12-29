import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { Conversa, FalaDaEmpresa, FalaDoCliente, Selo } from '../pecas';
import { TEXTOS } from './atendimento.textos';
import './atendimento.css';

/** A conversa em que o cliente marca um horário sozinho. */
export function Atendimento({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular>
        <Conversa
          selo={<Selo icone="casa" cor="mostarda" />}
          empresa={textos.empresa}
          situacao={textos.situacao}
          dia={textos.dia}
          mensagem={textos.mensagem}
        >
          <FalaDoCliente hora="9:38">{textos.pergunta}</FalaDoCliente>
          <FalaDaEmpresa hora="9:38">{textos.resposta}</FalaDaEmpresa>
          <span className="tela-atendimento-horas">
            <b>{textos.primeiraHora}</b>
            <b className="tela-atendimento-escolhida">{textos.horaEscolhida}</b>
            <b>{textos.ultimaHora}</b>
          </span>
          <FalaDoCliente hora="9:39">{textos.horaEscolhida}</FalaDoCliente>
          <span className="tela-atendimento-marcado">
            <Selo icone="agenda" cor="cobalto" />
            <span>
              <b>{textos.marcado}</b>
              <small>{textos.horario}</small>
            </span>
            <span className="tela-atendimento-acoes">
              <span>{textos.mapa}</span>
              <span>{textos.remarcar}</span>
            </span>
          </span>
          <FalaDaEmpresa hora="9:39">{textos.aviso}</FalaDaEmpresa>
          <FalaDoCliente hora="9:40">{textos.obrigada}</FalaDoCliente>
        </Conversa>
      </Celular>
    </Quadro>
  );
}
