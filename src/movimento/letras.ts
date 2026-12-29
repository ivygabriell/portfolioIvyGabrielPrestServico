// As letras que se movem uma a uma (R-21, R-14). O contrato está no LEIA.md.
import { CHEGAR, ateOFim, comoRef, entrarUmaVez, semMovimento } from './entrada';

/** As partes de texto que se veem no elemento, na ordem. */
function textosDe(elemento: Element): Text[] {
  const passo = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  const textos: Text[] = [];
  while (passo.nextNode()) {
    const { currentNode } = passo;
    const soNoLeitor = currentNode.parentElement?.closest('.so-leitor');
    if (currentNode instanceof Text && !soNoLeitor) textos.push(currentNode);
  }
  return textos;
}

/** Cada letra do texto e a caixa em que o navegador a desenhou. Espaço não tem o que mover, nem a que não se vê. */
function medirLetras(texto: Text) {
  const trecho = document.createRange();
  let inicio = 0;
  return [...texto.data].flatMap((letra) => {
    trecho.setStart(texto, inicio);
    inicio += letra.length;
    trecho.setEnd(texto, inicio);
    const caixa = trecho.getBoundingClientRect();
    return letra.trim() && caixa.width > 0 ? [{ letra, caixa }] : [];
  });
}

/**
 * Põe em cima do texto uma cópia de cada letra, no mesmo lugar, e deixa o texto transparente. O texto
 * de verdade não sai da página: as linhas não mudam, o leitor de tela lê a frase inteira, e a busca
 * a encontra. A cópia é desenhada pelo CSS, e por isso não conta como texto.
 */
function separarLetras(elemento: HTMLElement) {
  const base = elemento.getBoundingClientRect();
  const camada = document.createElement('span');
  camada.className = 'letras';
  camada.setAttribute('aria-hidden', 'true');
  const letras = textosDe(elemento)
    .flatMap(medirLetras)
    .map(({ letra, caixa }) => {
      const copia = document.createElement('i');
      copia.dataset.letra = letra;
      copia.style.left = `${caixa.left - base.left - elemento.clientLeft}px`;
      copia.style.top = `${caixa.top - base.top - elemento.clientTop}px`;
      copia.style.setProperty('--altura', `${caixa.height}px`);
      return copia;
    });
  camada.append(...letras);
  elemento.append(camada);
  elemento.dataset.separado = '';
  const juntar = () => {
    camada.remove();
    delete elemento.dataset.separado;
  };
  return { letras, juntar };
}

/** Move a letra dentro da caixa dela, que a corta em cima e embaixo. */
const moverLetra = (letra: HTMLElement, quadros: Keyframe[], tempo: KeyframeAnimationOptions) =>
  letra.animate(quadros, { ...tempo, pseudoElement: '::before' });

function subirLetras(
  elemento: HTMLElement,
  duration: number,
  intervalo: (total: number) => number,
) {
  const mover = () => {
    const { letras, juntar } = separarLetras(elemento);
    const passo = intervalo(letras.length);
    const animacoes = letras.map((letra, i) =>
      moverLetra(letra, [{ transform: 'translateY(115%)' }, { transform: 'none' }], {
        duration,
        delay: i * passo,
        easing: CHEGAR,
        fill: 'backwards',
      }),
    );
    return ateOFim(animacoes, juntar);
  };
  return entrarUmaVez(elemento, { partes: [elemento], visivel: 0.5, mover });
}

/** As letras do título sobem de trás da linha, em até 0,9 s. Use como ref: `<h2 ref={tituloQueSobe}>`. */
export const tituloQueSobe = comoRef((titulo) =>
  subirLetras(titulo, 460, (total) => Math.min(26, 420 / total)),
);

/** O logo do rodapé se forma letra por letra. */
export const logoQueSobe = comoRef((logo) => subirLetras(logo, 480, () => 70));

/** Quanto tempo depois de um giro o mouse pode pedir outro. */
const DESCANSO = 650;

/** As letras do botão giram uma vez quando o mouse chega, e o ícone balança. Use como ref. */
export const letrasQueGiram = comoRef((botao) => {
  const fim = new AbortController();
  let livre = 0;
  let parar = () => {};

  function girar({ pointerType }: PointerEvent) {
    if (pointerType !== 'mouse' || performance.now() < livre || semMovimento()) return;
    livre = performance.now() + DESCANSO;
    parar();
    const { letras, juntar } = separarLetras(botao);
    const giros = letras.map((letra, i) =>
      moverLetra(
        letra,
        [
          { transform: 'none', easing: 'ease-in' },
          { transform: 'translateY(-120%)', offset: 0.42 },
          { transform: 'translateY(120%)', offset: 0.43, easing: CHEGAR },
          { transform: 'none' },
        ],
        { duration: 430, delay: i * 13 },
      ),
    );
    const icones = [...botao.querySelectorAll('svg')].map((icone) =>
      icone.animate(
        { transform: ['none', 'rotate(-14deg) scale(1.15)', 'none'] },
        { duration: 420, easing: CHEGAR },
      ),
    );
    parar = ateOFim([...giros, ...icones], juntar);
  }

  botao.addEventListener('pointerenter', girar, { signal: fim.signal });
  return () => {
    fim.abort();
    parar();
  };
});
