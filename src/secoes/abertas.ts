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
}
const COMECO: Escolha = { atual: 0 };

export function useAbertas() {
  // Sem script, ninguém fecha nada: o HTML pronto não avisa que um item não fecha.
  const umPorVez = !useSyncExternalStore(ouvirLargura, emLista, () => true);
  const [escolha, setEscolha] = useState(COMECO);
  const [abertos, setAbertos] = useState([COMECO.atual]);
  const { atual } = escolha;
  // Os que fecharam quando a tela alargou não reabrem se ela estreita: empurrariam o item que a pessoa lê.
  if (umPorVez && (abertos.length !== 1 || abertos[0] !== atual)) setAbertos([atual]);
  const estaAberta = (i: number) => abertos.includes(i);

  function tocar(i: number) {
    if (umPorVez && i === atual) return;
    setEscolha({ atual: i });
    if (!umPorVez)
      setAbertos(estaAberta(i) ? abertos.filter((aberto) => aberto !== i) : [...abertos, i]);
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
