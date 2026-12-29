import type { Idioma } from '../../textos/tipos';
import { Celular, Quadro } from '../molduras';
import { Conversa, FalaDaEmpresa, FalaDoCliente, Selo } from '../pecas';
import { TEXTOS } from './robo.textos';
import './robo.css';

/** O atendimento igual para todo mundo: um menu de números que não entende o cliente. */
export function Robo({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-celular">
      <Celular className="tela-robo">
        <Conversa
          selo={<Selo icone="casa" cor="tinta" />}
          empresa={textos.nome}
          situacao={textos.situacao}
          dia={textos.dia}
          mensagem={textos.mensagem}
        >
          <FalaDaEmpresa hora="9:38">
            <span>{textos.escolha}</span>
            <span>{textos.vendas}</span>
            <span>{textos.suporte}</span>
            <span>{textos.financeiro}</span>
            <span>{textos.voltar}</span>
          </FalaDaEmpresa>
          <FalaDoCliente hora="9:39">{textos.oi}</FalaDoCliente>
          <FalaDaEmpresa hora="9:39">{textos.invalida}</FalaDaEmpresa>
          <FalaDaEmpresa hora="9:39">
            <span>{textos.escolha}</span>
            <span>{textos.vendas}</span>
            <span>{textos.suporte}</span>
          </FalaDaEmpresa>
        </Conversa>
      </Celular>
    </Quadro>
  );
}
