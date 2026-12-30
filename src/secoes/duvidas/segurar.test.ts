// @vitest-environment jsdom
// A pergunta tocada não sai do lugar no celular (R-12), com o relógio simulado.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { segurarNaTela } from './segurar';

/** Avisa que um bloco mudou de tamanho, se alguém ainda observa os blocos. */
let mudarTamanho: () => void;
/** O jsdom não anima: a resposta cuja altura ainda muda. Só há uma, e só depois do toque. */
let abrindo: Element | null;
beforeEach(() => {
  vi.useFakeTimers();
  abrindo = null;
  Element.prototype.getAnimations = function () {
    return this === abrindo ? [{} as Animation] : [];
  };
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observados = 0;
      constructor(aoMudar: () => void) {
        mudarTamanho = () => {
          if (this.observados > 0) aoMudar();
        };
      }
      observe() {
        this.observados += 1;
      }
      disconnect() {
        this.observados = 0;
      }
    },
  );
  document.body.innerHTML = '<p class="duvida"><i class="duvida-resposta"></i></p>'.repeat(2);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
});

/** O jsdom não desenha: o bloco recebe o lugar que teria. */
const medirTopo = (bloco: HTMLElement, value: number) =>
  Object.defineProperty(bloco, 'offsetTop', { value, configurable: true });

/** A segunda pergunta é tocada e, com a primeira fechando, sobe 150 px na página. */
function tocarNaQueSobe() {
  const rolar = vi.fn();
  vi.stubGlobal('scrollBy', rolar);
  const { segurar, desligar } = segurarNaTela(document.body);
  const segunda = document.querySelectorAll<HTMLElement>('.duvida')[1] ?? document.body;
  medirTopo(segunda, 300);
  segurar(segunda);
  abrindo = document.querySelector('.duvida-resposta');
  return {
    rolar,
    desligar,
    subir() {
      medirTopo(segunda, 150);
      mudarTamanho();
    },
    /** O último passo da abertura, no quadro em que ela acaba. */
    acabar() {
      medirTopo(segunda, 140);
      abrindo = null;
      vi.advanceTimersByTime(20);
    },
  };
}

it('R-12: no celular, a página acompanha a pergunta tocada, que não sai do lugar', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  subir();
  expect(rolar.mock.calls).toEqual([[{ top: -150, behavior: 'instant' }]]);
});

it('R-12: se a pessoa rola durante a abertura, a página não a puxa de volta', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  window.dispatchEvent(new Event('touchmove'));
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

it('R-12: depois da abertura, um bloco que muda de tamanho não rola a página', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  abrindo = null;
  vi.advanceTimersByTime(1000);
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

it('R-12: num aparelho lento, a página acompanha a pergunta até a abertura acabar', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  vi.advanceTimersByTime(3000);
  subir();
  expect(rolar.mock.calls).toEqual([[{ top: -150, behavior: 'instant' }]]);
});

it('R-12: o último passo da abertura também é compensado, e só então a página é solta', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir, acabar } = tocarNaQueSobe();
  vi.advanceTimersByTime(100);
  subir();
  acabar();
  expect(rolar.mock.calls.at(-1)).toEqual([{ top: -10, behavior: 'instant' }]);
  expect(document.documentElement.style.getPropertyValue('overflow-anchor')).toBe('');
});

it('R-12: no computador, a página não rola', () => {
  const { rolar, subir } = tocarNaQueSobe();
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

it('desligado no meio da abertura, não rola mais a página e devolve a rolagem do navegador', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir, desligar } = tocarNaQueSobe();
  desligar();
  subir();
  expect(rolar).not.toHaveBeenCalled();
  expect(document.documentElement.style.getPropertyValue('overflow-anchor')).toBe('');
});
