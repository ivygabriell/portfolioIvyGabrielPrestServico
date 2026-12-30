// O que se move ao trocar de categoria (R-21): o bot pula para a aba escolhida, e o endereço é
// digitado. Os tempos e as distâncias são os do protótipo.
import { animarBots } from '../../movimento/bots';
import { suaviza } from '../../movimento/contas';
import { semMovimento } from '../../movimento/entrada';

interface Ponto {
  x: number;
  y: number;
}

const DURACAO_DO_PULO = 520;
const ALTURA_DO_PULO = 50;
const TEMPO_DE_CADA_LETRA = 32;

/** Onde o bot está no caminho, com o avanço de 0 a 1: vai de uma aba à outra por cima. */
export function noArco(de: Ponto, ate: Ponto, avanco: number): Ponto {
  const parte = suaviza(avanco);
  return {
    x: de.x + (ate.x - de.x) * parte,
    y: de.y + (ate.y - de.y) * parte - Math.sin(Math.PI * avanco) * ALTURA_DO_PULO,
  };
}

/** As letras do nome já digitadas depois de tantos milissegundos. */
export const digitado = (nome: string, ms: number) =>
  nome.slice(0, Math.max(0, Math.floor(ms / TEMPO_DE_CADA_LETRA)));

function achar(cena: HTMLElement, seletor: string) {
  const parte = cena.querySelector<HTMLElement>(seletor);
  if (!parte) throw new Error(`Trabalhos ficou sem ${seletor}.`);
  return parte;
}

/** Põe o bot em cima da aba escolhida e o mantém lá. Chame num efeito, e desligue ao desmontar. */
export function ligarBot(cena: HTMLElement) {
  const bot = achar(cena, '.bot');
  const janela = achar(cena, '.trabalhos-janela');
  const abas = achar(cena, '.trabalhos-abas');
  const aba = () => achar(abas, '[aria-pressed="true"]');

  /** O alto da janela, no meio da aba, sem passar das pontas. A entrada da janela não conta. */
  function lugarDaAba(): Ponto {
    const { offsetLeft, offsetWidth } = aba();
    const margem = bot.offsetWidth / 2 + 14;
    const meio = offsetLeft + offsetWidth / 2 - abas.scrollLeft;
    const x = Math.max(margem, Math.min(janela.offsetWidth - margem, meio));
    return { x: janela.offsetLeft + x, y: janela.offsetTop + 2 };
  }

  let lugar = lugarDaAba();
  let pulo: { de: Ponto; inicio: number } | undefined;
  let digitando: { letras: Text; nome: string; inicio: number } | undefined;

  function pisar(ponto: Ponto) {
    lugar = ponto;
    bot.style.setProperty('--x', `${ponto.x.toFixed(1)}px`);
    bot.style.setProperty('--y', `${ponto.y.toFixed(1)}px`);
  }
  const pisarNaAba = () => {
    if (!pulo) pisar(lugarDaAba());
  };

  function terminarDeDigitar() {
    if (digitando) digitando.letras.data = digitando.nome;
    digitando = undefined;
  }
  function digitar(agora: number) {
    if (!digitando) return;
    const { letras, nome, inicio } = digitando;
    letras.data = digitado(nome, agora - inicio);
    if (letras.data === nome) digitando = undefined;
  }

  const animados = animarBots(cena, {
    movimento: {
      avancar(_dt, agora) {
        const alvo = lugarDaAba();
        const avanco = pulo ? Math.max(0, agora - pulo.inicio) / DURACAO_DO_PULO : 1;
        digitar(agora);
        if (pulo && avanco < 1) {
          pisar(noArco(pulo.de, alvo, avanco));
          return true;
        }
        if (pulo) animados.bots[0]?.amassar(5);
        pulo = undefined;
        pisar(alvo);
        return digitando !== undefined;
      },
      terminar() {
        terminarDeDigitar();
        pulo = undefined;
        pisarNaAba();
      },
    },
  });
  pisarNaAba();

  // Com o laço parado, só isto acompanha a aba: a fileira que rola, a janela que muda e a fonte que
  // chega depois.
  const fim = new AbortController();
  abas.addEventListener('scroll', pisarNaAba, { signal: fim.signal, passive: true });
  const tamanhos = new ResizeObserver(pisarNaAba);
  [janela, ...abas.children].forEach((parte) => tamanhos.observe(parte));

  return {
    irParaEscolhida() {
      const { offsetLeft, offsetWidth } = aba();
      // No celular, a aba escolhida vem para dentro da tela. Só a fileira rola, e não a página.
      abas.scrollTo({
        left: offsetLeft - (abas.clientWidth - offsetWidth) / 2,
        behavior: semMovimento() ? 'instant' : 'smooth',
      });
      terminarDeDigitar();
      const inicio = performance.now();
      const letras = achar(cena, '[data-escolhida="true"] .trabalhos-endereco span').firstChild;
      if (letras instanceof Text) digitando = { letras, nome: letras.data, inicio };
      pulo = { de: lugar, inicio };
      animados.bots[0]?.amassar(-3);
      animados.acordar();
    },
    desligar() {
      fim.abort();
      tamanhos.disconnect();
      animados.desligar();
    },
  };
}
