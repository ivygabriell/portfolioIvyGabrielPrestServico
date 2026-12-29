// As partes que as telas dividem. Os desenhos vêm do protótipo aprovado.
import './pecas.css';

/** Traços num quadro de 24 × 24. */
const ICONES = {
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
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
