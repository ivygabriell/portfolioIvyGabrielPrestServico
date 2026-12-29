import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Botao, Cabeca, Etiqueta, Selo } from '../pecas';
import { TEXTOS } from './ia.textos';
import './ia.css';

/** O assistente responde com os dados da empresa. É a tela que abre o topo. */
export function Ia({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const itens = [
    { nome: textos.madeira, prazo: textos.naQuinta },
    { nome: textos.verniz, prazo: textos.naSexta },
    { nome: textos.puxadores, prazo: textos.naSexta },
  ];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-ia">
        <Cabeca titulo={textos.titulo} apoio={textos.apoio} acao={textos.novaPergunta} />
        <span className="tela-ia-pergunta">{textos.pergunta}</span>
        <span className="tela-cartao tela-ia-resposta">
          <span className="tela-ia-titulo">
            <Selo icone="faisca" cor="cobalto" />
            <b>{textos.resposta}</b>
          </span>
          {itens.map(({ nome, prazo }) => (
            <span className="tela-ia-item" key={nome}>
              <b>{nome}</b>
              <small>{prazo}</small>
              <Etiqueta cor="mostarda">{textos.comprar}</Etiqueta>
            </span>
          ))}
          <span className="tela-ia-acoes">
            <Botao>{textos.montar}</Botao>
            <span>{textos.dados}</span>
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
