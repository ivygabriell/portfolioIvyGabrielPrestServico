// Os bots trazem a placa (R-13, R-21, R-14). Os números são os do protótipo aprovado.
import { acompanharAperto } from '../../movimento/aperto';
import { animarBots } from '../../movimento/bots';
import { quandoCalma } from '../../movimento/calma';
import { avancarPulo } from '../../movimento/contas';
import { comoRef, semMovimento } from '../../movimento/entrada';
import { tituloQueSobe } from '../../movimento/letras';
import { quandoParar } from '../../movimento/quando-parar';

/** Quanto dura a viagem, em milissegundos. */
const VIAGEM = 2100;
/** O tempo entre um passo e o outro. */
const PASSO = 150;
/** Quanto a viagem fica parada, no máximo, por um aperto. */
const PRAZO_DO_APERTO = 1000;

/** Em quanto tempo a placa passa de reta ao balanço inteiro. */
const COMECO_DO_BALANCO = 300;

/**
 * Traz a placa uma vez, quando a cena chega à tela. Até lá ela espera transparente, no lugar: o
 * teclado e o clique já a alcançam, e nada passa da borda. Use como ref na cena.
 */
export const trazerPlaca = comoRef((cena) => {
  const fim = new AbortController();
  const { signal } = fim;
  const botao = cena.querySelector('.botao');
  const titulo = cena.querySelector('h2');
  let apertada = false;
  let andado = 0;
  let ultimo: number | undefined;
  let passos = 0;
  let reta: number | undefined;
  let pulo = { altura: 0, subida: 0 };
  let largou = false;
  let pararDeEsperar = () => {};
  let desligarTitulo = () => {};

  const por = (nome: string, valor: string) => cena.style.setProperty(nome, valor);

  /** Para de esperar a cena chegar à tela. */
  function largarEspera() {
    largou = true;
    observador.disconnect();
    pararDeEsperar();
  }
  /** A placa no lugar, de onde quer que ela esteja. */
  function chegar() {
    largarEspera();
    delete cena.dataset.placa;
    // A rolagem pode já ter passado do título. Ele não espera a volta: a placa ficaria com um vazio.
    // O que ainda está abaixo da tela espera, para subir quando a pessoa chegar, e o que já sobe segue.
    const subindo = titulo?.dataset.separado !== undefined;
    if (titulo && !subindo && titulo.getBoundingClientRect().top < innerHeight) desligarTitulo();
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
    // As letras do título são medidas quando ele entra na tela. Com a placa inclinada, a cópia delas
    // sairia do lugar.
    if (titulo?.dataset.espera !== undefined) reta = andado;
    const solta = reta === undefined ? 0 : Math.min(1, (andado - reta) / COMECO_DO_BALANCO);
    // Perto do fim, a placa para de balançar.
    const forca = Math.min(1, (1 - avanco) * 5);
    por('--vinda', `${(-(innerWidth + 60) * (1 - avanco) ** 2.2).toFixed(1)}px`);
    por('--impulso', `${(-Math.abs(Math.sin(andado / PASSO)) * 4 * forca).toFixed(1)}px`);
    por('--balanco', `${(Math.sin(andado / 95) * 0.55 * forca * solta).toFixed(3)}deg`);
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
    desligarTitulo = tituloQueSobe(titulo);
    acordar();
  }

  const observador = new IntersectionObserver((entradas) => {
    // No Firefox e no WebKit, um aviso do observador ainda pode chegar depois do disconnect.
    if (largou) return;
    largarEspera();
    if (entradas.at(-1)?.isIntersecting || semMovimento()) return;
    cena.dataset.placa = 'fora';
    const desligarCalma = quandoCalma(cena, partir, 0.4);
    // A rolagem pode parar com só uma beirada da cena à vista: a placa não fica escondida ali.
    const desligarParada = quandoParar(cena, partir);
    pararDeEsperar = () => {
      desligarCalma();
      desligarParada();
    };
  });
  observador.observe(cena);

  const soltarAperto = acompanharAperto(cena, {
    apertar: () => (apertada = true),
    soltar: () => (apertada = false),
    prazo: PRAZO_DO_APERTO,
  });

  function impulsionar() {
    if (cena.dataset.placa || pulo.altura > 0 || semMovimento()) return;
    pulo = { altura: 0, subida: 170 };
    bots.forEach((bot) => bot.pular(170));
    acordar();
  }
  /** Quem chega pelo teclado vê o botão na hora. O foco do clique não conta: o botão pularia. */
  const focar = () => {
    if (!botao?.matches(':focus-visible')) return;
    if (cena.dataset.placa) chegar();
    else impulsionar();
  };

  botao?.addEventListener('pointerenter', impulsionar, { signal });
  botao?.addEventListener('focus', focar, { signal });
  addEventListener('beforeprint', chegar, { signal });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', chegar, { signal });

  return () => {
    fim.abort();
    soltarAperto();
    desligarTitulo();
    desligar();
    chegar();
  };
});
