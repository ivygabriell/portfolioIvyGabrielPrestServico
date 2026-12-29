// Os bots trazem a placa (R-13, R-21, R-14). Os números são os do protótipo aprovado.
import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';
import { avancarPulo } from '../../movimento/contas';
import { comoRef, semMovimento } from '../../movimento/entrada';
import { tituloQueSobe } from '../../movimento/letras';

/** Quanto dura a viagem, em milissegundos. */
const VIAGEM = 2100;
/** O tempo entre um passo e o outro. */
const PASSO = 150;
/** Com menos da cena à vista do que a viagem pede, ela começa depois deste tempo sem rolagem. */
const PARADA = 1000;
/** O clique do toque só vem um pouco depois de o dedo sair. */
const DEPOIS_DE_SOLTAR = 100;
/** Arrastar um link ou abrir o menu dele engole o aviso de que a pessoa soltou. */
const PRAZO_DO_APERTO = 1000;

/**
 * Traz a placa uma vez, quando a cena chega à tela. Até lá ela espera transparente, no lugar: o
 * teclado e o clique já a alcançam, e nada passa da borda. Use como ref na cena.
 */
export const trazerPlaca = comoRef((cena) => {
  const fim = new AbortController();
  const { signal } = fim;
  const botao = cena.querySelector('.botao');
  let andado = 0;
  let ultimo: number | undefined;
  let passos = 0;
  let apertada = false;
  let pulo = { altura: 0, subida: 0 };
  let relogio: ReturnType<typeof setTimeout> | undefined;
  let soltura: ReturnType<typeof setTimeout> | undefined;
  let desligarCalma = () => {};
  let desligarTitulo = () => {};

  const por = (nome: string, valor: string) => cena.style.setProperty(nome, valor);

  /** Para de esperar a cena chegar à tela. */
  function largarEspera() {
    observador.disconnect();
    desligarCalma();
    clearTimeout(relogio);
  }
  /** A placa no lugar, de onde quer que ela esteja. */
  function chegar() {
    largarEspera();
    delete cena.dataset.placa;
    pulo = { altura: 0, subida: 0 };
    ['--vinda', '--impulso', '--balanco'].forEach((nome) => cena.style.removeProperty(nome));
  }

  function viajar(agora: number) {
    if (!apertada) andado += agora - (ultimo ?? agora);
    ultimo = agora;
    const avanco = Math.min(1, andado / VIAGEM);
    if (avanco === 1) {
      chegar();
      bots.forEach((bot) => bot.amassar(5));
      return;
    }
    // Perto do fim, a placa para de balançar.
    const forca = Math.min(1, (1 - avanco) * 5);
    por('--vinda', `${(-(innerWidth + 60) * (1 - avanco) ** 2.2).toFixed(1)}px`);
    por('--impulso', `${(-Math.abs(Math.sin(andado / PASSO)) * 4 * forca).toFixed(1)}px`);
    por('--balanco', `${(Math.sin(andado / 95) * 0.55 * forca).toFixed(3)}deg`);
    const passo = Math.floor(andado / PASSO);
    if (passo === passos || avanco > 0.9) return;
    passos = passo;
    bots.filter((_, i) => i % 2 === passo % 2).forEach((bot) => bot.pular(130));
  }

  const { bots, acordar, desligar } = animarBots(cena, {
    salto: () => 150,
    // No caminho, eles olham para a frente; depois, para a placa.
    olha: () => {
      const { left, width, bottom } = cena.getBoundingClientRect();
      return cena.dataset.placa
        ? { x: innerWidth + 400, y: bottom - 40 }
        : { x: left + width / 2, y: bottom - 200 };
    },
    movimento: {
      avancar(dt, agora) {
        if (cena.dataset.placa === 'vindo') {
          viajar(agora);
          return cena.dataset.placa === 'vindo';
        }
        if (pulo.altura === 0 && pulo.subida === 0) return false;
        pulo = avancarPulo(pulo, dt);
        por('--impulso', `${(-pulo.altura).toFixed(1)}px`);
        return pulo.altura > 0;
      },
      terminar: chegar,
    },
  });

  function partir() {
    if (cena.dataset.placa !== 'fora') return;
    largarEspera();
    cena.dataset.placa = 'vindo';
    por('--vinda', `${-(innerWidth + 60)}px`);
    // Só agora: na espera, ele já conta como à vista, e as letras subiriam sem ninguém ver.
    desligarTitulo = tituloQueSobe(cena.querySelector('h2'));
    acordar();
  }

  let naTela = false;
  /** A rolagem pode parar com só uma beirada da cena à vista: a placa não fica escondida ali. */
  function contarParada() {
    clearTimeout(relogio);
    if (naTela && cena.dataset.placa === 'fora') relogio = setTimeout(partir, PARADA);
  }
  const observador = new IntersectionObserver((entradas) => {
    naTela = entradas.at(-1)?.isIntersecting ?? naTela;
    if (cena.dataset.placa === 'fora') contarParada();
    else if (naTela || semMovimento()) largarEspera();
    else {
      cena.dataset.placa = 'fora';
      desligarCalma = quandoCalma(cena, partir, 0.4);
      addEventListener('scroll', contarParada, { signal, passive: true });
    }
  });
  observador.observe(cena);

  function impulsionar() {
    if (cena.dataset.placa || pulo.altura > 0 || semMovimento()) return;
    pulo = { altura: 0, subida: 170 };
    bots.forEach((bot) => bot.pular(170));
    acordar();
  }
  /** Sem isto, o botão sairia de baixo do ponteiro, e o clique se perderia. */
  function apertar() {
    apertada = true;
    clearTimeout(soltura);
    soltura = setTimeout(soltar, PRAZO_DO_APERTO);
  }
  const soltar = () => (apertada = false);
  const contarSoltura = () => {
    clearTimeout(soltura);
    soltura = setTimeout(soltar, DEPOIS_DE_SOLTAR);
  };
  /** Quem chega pelo teclado vê o botão na hora. O foco do clique não conta: o botão pularia. */
  const focar = () => {
    if (!botao?.matches(':focus-visible')) return;
    if (cena.dataset.placa) chegar();
    else impulsionar();
  };

  botao?.addEventListener('pointerenter', impulsionar, { signal });
  botao?.addEventListener('focus', focar, { signal });
  cena.addEventListener('pointerdown', apertar, { signal });
  addEventListener('pointerup', contarSoltura, { signal });
  addEventListener('pointercancel', contarSoltura, { signal });
  addEventListener('beforeprint', chegar, { signal });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', chegar, { signal });

  return () => {
    fim.abort();
    clearTimeout(soltura);
    desligarTitulo();
    desligar();
    chegar();
  };
});
