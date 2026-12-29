// As partes que as telas dividem. Os desenhos vêm do protótipo aprovado.
import type { ReactNode } from 'react';
import './pecas.css';

/** Traços num quadro de 24 × 24. */
const ICONES = {
  agenda: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M8 15h2M14 15h2',
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  envia: 'M4 12l16-8-6 16-3-6.5zM11 13.5L20 4',
  faisca: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5',
  fone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  lido: 'M2 13l4 4 8-9M11 16l1 1 8-9',
  mais: 'M12 5v14M5 12h14',
  sino: 'M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4',
  voltar: 'M15 6l-6 6 6 6',
  wifi: 'M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M12 17.5h.01',
};
export type NomeDoIcone = keyof typeof ICONES;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="tela-icone" viewBox="0 0 24 24">
      <path d={ICONES[nome]} />
    </svg>
  );
}

interface PropsDoSelo {
  icone: NomeDoIcone;
  cor: 'cobalto' | 'mostarda';
}

/** O quadrado colorido com um ícone. */
export function Selo({ icone, cor }: PropsDoSelo) {
  return (
    <span className={`tela-selo tela-selo-${cor}`}>
      <Icone nome={icone} />
    </span>
  );
}

/** O botão da ação principal da tela. Só desenho: não é um <button>. */
export function Botao({ children }: { children: ReactNode }) {
  return <span className="tela-botao">{children}</span>;
}

interface PropsDaEtiqueta {
  cor: 'mostarda';
  children: ReactNode;
}

/** O estado de um item, como "Comprar". */
export function Etiqueta({ cor, children }: PropsDaEtiqueta) {
  return <span className={`tela-etiqueta tela-etiqueta-${cor}`}>{children}</span>;
}

interface PropsDaCabeca {
  titulo: string;
  apoio: string;
  acao: string;
}

/** O alto de uma tela de notebook: o título, os avisos e a ação. */
export function Cabeca({ titulo, apoio, acao }: PropsDaCabeca) {
  return (
    <span className="tela-cabeca">
      <span className="tela-cabeca-texto">
        <b>{titulo}</b>
        <span>{apoio}</span>
      </span>
      <span className="tela-avisos">
        <Icone nome="sino" />
      </span>
      <Botao>
        <Icone nome="mais" />
        {acao}
      </Botao>
    </span>
  );
}

/** A hora, a rede e a bateria, no alto de toda tela de celular. */
export function BarraDoCelular() {
  return (
    <span className="tela-barra">
      <b>9:41</b>
      <span className="tela-barra-rede">
        <Icone nome="wifi" />
        <span className="tela-bateria" />
      </span>
    </span>
  );
}

interface PropsDaFoto {
  /** Um arquivo de public/telas/. */
  nome: `foto-${string}.webp`;
  /** A classe com a largura e a altura: sem elas, a foto empurraria a tela ao chegar. */
  className: string;
}

/** Uma foto de exemplo, que o navegador só busca perto da tela. */
export function Foto({ nome, className }: PropsDaFoto) {
  return (
    <img
      className={`tela-foto ${className}`}
      src={`/telas/${nome}`}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
