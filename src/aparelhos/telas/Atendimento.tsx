import type { ReactNode } from 'react';
import type { TextosDasTelas } from '../../textos/telas';
import { Celular, Quadro } from '../molduras';
import { BarraDoCelular, Icone, Selo } from '../pecas';
import './atendimento.css';

interface PropsDaFala {
  hora: string;
  children: ReactNode;
}

/** O que o cliente da empresa escreve, com a marca de lido. */
function DoCliente({ hora, children }: PropsDaFala) {
  return (
    <span className="tela-atendimento-fala tela-atendimento-cliente">
      {children}
      <small>
        {hora}
        <Icone nome="lido" />
      </small>
    </span>
  );
}

function DaEmpresa({ hora, children }: PropsDaFala) {
  return (
    <span className="tela-atendimento-fala tela-atendimento-empresa">
      {children}
      <small>{hora}</small>
    </span>
  );
}

/** A conversa em que o cliente marca um horário sozinho. */
export function Atendimento({ textos: { atendimento } }: { textos: TextosDasTelas }) {
  return (
    <Quadro className="quadro-celular">
      <Celular className="tela-atendimento">
        <BarraDoCelular />
        <span className="tela-atendimento-cabeca">
          <Icone nome="voltar" />
          <Selo icone="casa" cor="mostarda" />
          <span>
            <b>{atendimento.empresa}</b>
            <small>{atendimento.situacao}</small>
          </span>
          <Icone nome="fone" />
        </span>
        <span className="tela-atendimento-conversa">
          <span className="tela-atendimento-dia">{atendimento.dia}</span>
          <DoCliente hora="9:38">{atendimento.pergunta}</DoCliente>
          <DaEmpresa hora="9:38">{atendimento.resposta}</DaEmpresa>
          <span className="tela-atendimento-horas">
            <b>{atendimento.primeiraHora}</b>
            <b className="tela-atendimento-escolhida">{atendimento.horaEscolhida}</b>
            <b>{atendimento.ultimaHora}</b>
          </span>
          <DoCliente hora="9:39">{atendimento.horaEscolhida}</DoCliente>
          <span className="tela-atendimento-marcado">
            <Selo icone="agenda" cor="cobalto" />
            <span>
              <b>{atendimento.marcado}</b>
              <small>{atendimento.horario}</small>
            </span>
            <span className="tela-atendimento-acoes">
              <span>{atendimento.mapa}</span>
              <span>{atendimento.remarcar}</span>
            </span>
          </span>
          <DaEmpresa hora="9:39">{atendimento.aviso}</DaEmpresa>
          <DoCliente hora="9:40">{atendimento.obrigada}</DoCliente>
        </span>
        <span className="tela-atendimento-escrever">
          <span>
            <Icone nome="mais" />
            {atendimento.mensagem}
          </span>
          <b>
            <Icone nome="envia" />
          </b>
        </span>
      </Celular>
    </Quadro>
  );
}
