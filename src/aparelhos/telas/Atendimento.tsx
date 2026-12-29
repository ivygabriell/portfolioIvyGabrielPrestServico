import type { ReactNode } from 'react';
import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { BarraDoCelular, Icone, Selo } from '../pecas';
import { TEXTOS } from './atendimento.textos';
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
export function Atendimento({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular className="tela-atendimento">
        <BarraDoCelular />
        <span className="tela-atendimento-cabeca">
          <Icone nome="voltar" />
          <Selo icone="casa" cor="mostarda" />
          <span>
            <b>{textos.empresa}</b>
            <small>{textos.situacao}</small>
          </span>
          <Icone nome="fone" />
        </span>
        <span className="tela-atendimento-conversa">
          <span className="tela-atendimento-dia">{textos.dia}</span>
          <DoCliente hora="9:38">{textos.pergunta}</DoCliente>
          <DaEmpresa hora="9:38">{textos.resposta}</DaEmpresa>
          <span className="tela-atendimento-horas">
            <b>{textos.primeiraHora}</b>
            <b className="tela-atendimento-escolhida">{textos.horaEscolhida}</b>
            <b>{textos.ultimaHora}</b>
          </span>
          <DoCliente hora="9:39">{textos.horaEscolhida}</DoCliente>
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
          <DaEmpresa hora="9:39">{textos.aviso}</DaEmpresa>
          <DoCliente hora="9:40">{textos.obrigada}</DoCliente>
        </span>
        <span className="tela-atendimento-escrever">
          <span>
            <Icone nome="mais" />
            {textos.mensagem}
          </span>
          <b>
            <Icone nome="envia" />
          </b>
        </span>
      </Celular>
    </Quadro>
  );
}
