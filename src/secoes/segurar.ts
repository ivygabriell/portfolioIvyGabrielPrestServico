// O que segura a página em Serviços e em Dúvidas (R-08, R-12, R-14). Fica na abertura: o arquivo do
// movimento pode ainda não ter chegado quando a pessoa toca ou gira o tablet.
import { useEffect, useRef, type RefObject } from 'react';
import { emLista } from './abertas';
import { estaDentro } from './como-funciona/pagina';

/** O espaço que fica acima do último item tocado, em pixels: cabe o bot. */
const FOLGA = 70;

/** O que muda o lugar dos itens. O bot e as cenas também se animam, e não param. */
const mudaOLugar = (animacao: Animation) =>
  'transitionProperty' in animacao &&
  /grid|flex|padding|parte/.test(String(animacao.transitionProperty));

function segurarItem(lista: HTMLElement) {
  const fim = new AbortController();
  const { signal } = fim;
  const raiz = document.documentElement;
  let pedido = 0;
  let espera = 0;
  /** Se a pessoa estava dentro da seção na última vez em que os itens estavam em lista. */
  let dentro = false;

  const mexendo = () => lista.getAnimations({ subtree: true }).some(mudaOLugar);
  const devolverAncora = () => {
    cancelAnimationFrame(espera);
    raiz.style.removeProperty('overflow-anchor');
  };

  // Um laço só dele, e só durante a troca: o dos bots chega depois.
  function acompanhar(precisaAndar: (alto: number) => boolean) {
    const titulo = lista.querySelector('li[data-atual] h3') ?? lista;
    const { top } = titulo.getBoundingClientRect();
    if (precisaAndar(top)) scrollBy({ top: top - FOLGA, behavior: 'instant' });
    // Vai até os itens pararem, e não por um tempo fixo: num aparelho lento, a troca começa tarde.
    pedido = mexendo() ? requestAnimationFrame(() => acompanhar(precisaAndar)) : 0;
  }
  const soltar = () => cancelAnimationFrame(pedido);

  // Quem rola ou usa o teclado no meio da troca vai para onde quer. O gesto que abre o item vem
  // antes do segurar, e a repetição da tecla ainda segurada não conta.
  const agir = (gesto: Event) => {
    if (!(gesto instanceof KeyboardEvent && gesto.repeat)) soltar();
  };
  for (const gesto of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    addEventListener(gesto, agir, { signal, passive: true });

  // Depois do giro, a rolagem já é a da tela nova: o que vale é a última da lista.
  function anotar() {
    if (emLista()) dentro = estaDentro(lista.closest('section') ?? lista);
  }
  addEventListener('scroll', anotar, { signal, passive: true });

  /** O foco que estava num item que fechou vai para o título dele: sumido, ele voltaria ao começo. */
  function salvarFoco() {
    const { activeElement } = document;
    if (!activeElement || !lista.contains(activeElement)) return;
    const titulo = activeElement.closest('li')?.querySelector<HTMLElement>('h3 button');
    if (titulo?.getAttribute('aria-expanded') === 'false') titulo.focus({ preventScroll: true });
  }

  return {
    anotar,
    /** O item que acabou de abrir não sai pelo alto da tela. */
    segurar() {
      soltar();
      acompanhar((alto) => alto < FOLGA);
    },
    /**
     * O item abre para baixo, e nada anda. Só falta o navegador não compensar: com o título cortado pelo
     * alto da tela, o Firefox segura a página por uma parte que a abertura desloca.
     */
    deixarParada() {
      devolverAncora();
      raiz.style.setProperty('overflow-anchor', 'none');
      const esperar = () => {
        // O último passo precisa estar medido antes de o navegador voltar a segurar.
        lista.getBoundingClientRect();
        if (mexendo()) espera = requestAnimationFrame(esperar);
        else devolverAncora();
      };
      espera = requestAnimationFrame(esperar);
    },
    /** Só um item ficou aberto: quem estava na seção vai para ele. */
    ficarComUm() {
      salvarFoco();
      if (!dentro) return;
      dentro = false;
      soltar();
      acompanhar((alto) => Math.abs(alto - FOLGA) >= 1);
    },
    desligar() {
      soltar();
      devolverAncora();
      fim.abort();
    },
  };
}

/** Segura a página quando o tablet gira. O que devolve serve para segurar também no toque. */
export function useSegurar(lista: RefObject<HTMLElement | null>, umPorVez: boolean) {
  const item = useRef<ReturnType<typeof segurarItem>>(undefined);

  useEffect(() => {
    const { current } = lista;
    if (!current) return;
    item.current = segurarItem(current);
    return item.current.desligar;
  }, [lista]);

  useEffect(() => {
    if (umPorVez) item.current?.ficarComUm();
    else item.current?.anotar();
  }, [umPorVez]);

  return item;
}
