// Quais itens estão abertos em Serviços e em Dúvidas (R-08, R-12). Na lista do celular e do tablet, cada
// um abre e fecha por si: se o de cima fechasse, a página andaria. No computador, é um por vez.
import { useState, useSyncExternalStore } from 'react';

/** A largura em que as duas seções ficam em lista, como no estilo delas. */
const EM_LISTA = '(max-width: 899px)';

export const emLista = () => matchMedia(EM_LISTA).matches;

function ouvirLargura(avisar: () => void) {
  const largura = matchMedia(EM_LISTA);
  largura.addEventListener('change', avisar);
  return () => largura.removeEventListener('change', avisar);
}

interface Escolha {
  /** O último item tocado, aberto ou fechado: é nele que o bot fica. */
  atual: number;
  /** Só conta na lista: no computador, o aberto é sempre o atual. */
  abertos: number[];
}
const COMECO: Escolha = { atual: 0, abertos: [0] };

export function useAbertas() {
  // Sem script, ninguém fecha nada: o HTML pronto não avisa que um item não fecha.
  const umPorVez = !useSyncExternalStore(ouvirLargura, emLista, () => true);
  const [escolha, setEscolha] = useState(COMECO);
  const { atual, abertos } = escolha;
  const estaAberta = (i: number) => (umPorVez ? i === atual : abertos.includes(i));

  function tocar(i: number) {
    if (!umPorVez)
      setEscolha({
        atual: i,
        abertos: estaAberta(i) ? abertos.filter((aberto) => aberto !== i) : [...abertos, i],
      });
    else if (i !== atual) setEscolha({ atual: i, abertos: [i] });
  }

  return {
    /** Muda a cada toque que abre ou fecha, também no mesmo item. */
    escolha,
    atual,
    jaTocou: escolha !== COMECO,
    umPorVez,
    estaAberta,
    tocar,
  };
}
