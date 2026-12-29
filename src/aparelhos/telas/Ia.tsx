import type { TextosDasTelas } from '../../textos/telas';
import { Notebook, Quadro } from '../molduras';
import { Botao, Cabeca, Etiqueta, Selo } from '../pecas';
import './ia.css';

/** O assistente responde com os dados da empresa. É a tela que abre o topo. */
export function Ia({ textos: { ia } }: { textos: TextosDasTelas }) {
  const itens = [
    { nome: ia.madeira, prazo: ia.naQuinta },
    { nome: ia.verniz, prazo: ia.naSexta },
    { nome: ia.puxadores, prazo: ia.naSexta },
  ];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-ia">
        <Cabeca titulo={ia.titulo} apoio={ia.apoio} acao={ia.novaPergunta} />
        <span className="tela-ia-pergunta">{ia.pergunta}</span>
        <span className="tela-cartao tela-ia-resposta">
          <span className="tela-ia-titulo">
            <Selo icone="faisca" cor="cobalto" />
            <b>{ia.resposta}</b>
          </span>
          {itens.map(({ nome, prazo }) => (
            <span className="tela-ia-item" key={nome}>
              <b>{nome}</b>
              <small>{prazo}</small>
              <Etiqueta cor="mostarda">{ia.comprar}</Etiqueta>
            </span>
          ))}
          <span className="tela-ia-acoes">
            <Botao>{ia.montar}</Botao>
            <span>{ia.dados}</span>
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
