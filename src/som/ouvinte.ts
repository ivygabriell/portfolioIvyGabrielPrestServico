// O ouvinte da página (R-22): um só, no documento, decide o som de cada clique. As seções só marcam
// o elemento; o contrato está no LEIA.md.
import { TROCA_DE_TEMA, temaEscuro } from '../layout/tema';
import type { Tocador } from './tocador';
import { eSom, type Som } from './trechos';

const RESPONDE = 'a, button, [data-som]';
/** O botão do som e o do tema: o som deles vem da mudança, e não do clique. */
const FAZ_O_PROPRIO = 'proprio';
const JA_ESCOLHIDO = '[aria-pressed="true"], [aria-expanded="true"]';

interface Pedido {
  som: Som;
  posicao?: number;
}

/** O fim de uma rolagem com o dedo também é um touchend, e o navegador pode não liberar o áudio nele. */
const liberaOAudio = () => !('userActivation' in navigator) || navigator.userActivation.isActive;

const queResponde = ({ target }: Event) =>
  target instanceof Element ? target.closest<HTMLElement>(RESPONDE) : null;

function doMenu(botao: HTMLElement): Pedido {
  const lista = document.getElementById(botao.getAttribute('popovertarget') ?? '');
  return { som: lista?.matches(':popover-open') ? 'fecha' : 'abre' };
}

/** O som do elemento, como ele está antes de o clique mudar alguma coisa. */
function somDe(elemento: HTMLElement): Pedido | undefined {
  const marca = elemento.dataset.som ?? '';
  if (marca === FAZ_O_PROPRIO) return undefined;
  if (marca === 'menu') return doMenu(elemento);
  if (!eSom(marca) || elemento.matches(JA_ESCOLHIDO)) return { som: 'passo' };
  const iguais = [...document.querySelectorAll(`[data-som="${marca}"]`)];
  return { som: marca, posicao: iguais.indexOf(elemento) };
}

/** Liga os sons da página e devolve como desligar. */
export function ouvirPagina({
  acordar,
  conferirAba,
  tocar,
}: Pick<Tocador, 'acordar' | 'conferirAba' | 'tocar'>) {
  const fim = new AbortController();
  // Na descida, antes de a página cancelar o clique ou mudar o elemento.
  const opcoes = { signal: fim.signal, capture: true, passive: true };
  /** O gesto em curso já tem um som. O menu que fecha por causa dele fica quieto. */
  let gestoTemSom = false;

  document.addEventListener(
    'pointerdown',
    (evento) => {
      gestoTemSom = queResponde(evento) !== null;
      // Encostar o dedo ainda não libera o áudio. Apertar o mouse libera:
      // https://html.spec.whatwg.org/multipage/interaction.html#user-activation-processing-model
      acordar(evento.pointerType === 'mouse' ? 'libera' : 'comeca');
    },
    opcoes,
  );
  document.addEventListener(
    'keydown',
    ({ key }) => {
      gestoTemSom = key !== 'Escape';
      acordar(gestoTemSom ? 'libera' : 'comeca');
    },
    opcoes,
  );
  document.addEventListener(
    'touchend',
    () => {
      if (liberaOAudio()) acordar();
    },
    opcoes,
  );

  document.addEventListener(
    'click',
    (evento) => {
      const elemento = queResponde(evento);
      if (!elemento) return;
      gestoTemSom = true;
      const pedido = somDe(elemento);
      if (pedido) tocar(pedido.som, pedido.posicao);
    },
    opcoes,
  );
  // O Esc e o toque fora fecham o menu sem um clique em quem responde.
  document.addEventListener(
    'toggle',
    (evento) => {
      const { newState } = evento as ToggleEvent;
      if (newState === 'closed' && !gestoTemSom) tocar('fecha');
    },
    opcoes,
  );
  addEventListener(TROCA_DE_TEMA, () => tocar(temaEscuro() ? 'escuro' : 'claro'), opcoes);
  document.addEventListener('visibilitychange', conferirAba, opcoes);
  return () => fim.abort();
}
