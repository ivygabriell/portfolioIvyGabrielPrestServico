// @vitest-environment jsdom
// O som no celular (R-22, #157): o ouvinte e o tocador de verdade, com um áudio de mentira que imita
// o do iPhone. O que ele imita, no código do WebKit e nos defeitos abertos lá:
// - fora do gesto certo, o resume() não dá erro: ele espera. No toque, o gesto é o fim dele;
//   https://html.spec.whatwg.org/multipage/interaction.html#user-activation-processing-model
// - o aparelho pode demorar a ligar o áudio;
// - uma ligação o interrompe, e ele pode não voltar;
//   https://developer.mozilla.org/docs/Web/API/BaseAudioContext/state#resuming_interrupted_play_states_in_ios_safari
// - ele pode dizer que toca com o relógio parado, e o resume() não o conserta.
//   https://bugs.webkit.org/show_bug.cgi?id=276687
// - a sessão de áudio diz se o silencioso cala o site e se a música de outro aplicativo para.
//   https://www.w3.org/TR/audio-session/
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ouvirPagina } from './ouvinte';
import { criarTocador, type Tocador } from './tocador';

/** Quanto o aparelho leva para ligar o áudio, em milissegundos. */
let demoraParaLigar: number;
/** O navegador está dentro de um gesto que libera o áudio. */
let noGesto: boolean;
/** Quanto a pausa pedida pela página leva para acontecer. Até lá, o estado ainda é "running". */
let demoraParaPausar: number;
let audios: AudioDoIphone[];
/** Quantos áudios já estiveram abertos ao mesmo tempo. */
let maisAbertos: number;
/** Quando cada som saiu, em milissegundos do relógio da página. */
let sons: number[];
let sessao: { type: string };
/** O tipo da sessão quando cada áudio abriu, e quando cada pausa foi pedida. */
let tipoAoAbrir: string[];
let tipoAoPausar: string[];

class AudioDoIphone {
  state: AudioContextState = 'suspended';
  destination = {};
  /** Nada mais o faz andar. */
  travado = false;
  /** O volume de cada som pedido. */
  volumes: { ligado: boolean }[] = [];
  /** Os sons pedidos com o relógio parado. Eles saem quando ele volta, se ainda estiverem ligados. */
  private agendados: { ligado: boolean }[] = [];
  private ligando: ReturnType<typeof setTimeout> | undefined;
  private pausando: ReturnType<typeof setTimeout> | undefined;
  private voltaDepois = false;
  private andou = 0;
  private desde = 0;
  private esperando: (() => void)[] = [];

  constructor() {
    audios.push(this);
    tipoAoAbrir.push(sessao.type);
    maisAbertos = Math.max(maisAbertos, audios.filter(({ state }) => state !== 'closed').length);
  }
  get currentTime() {
    return (this.andou + (this.anda ? performance.now() - this.desde : 0)) / 1000;
  }
  resume() {
    // O WebKit faz uma coisa de cada vez: a volta pedida durante a pausa espera por ela.
    if (this.pausando !== undefined) {
      this.voltaDepois = true;
      return new Promise<void>((pronto) => this.esperando.push(pronto));
    }
    if (this.state === 'running') return Promise.resolve();
    if (noGesto && !this.travado) this.ligando ??= setTimeout(() => this.ligar(), demoraParaLigar);
    return new Promise<void>((pronto) => this.esperando.push(pronto));
  }
  private ligar() {
    this.state = 'running';
    this.desde = performance.now();
    this.esperando.splice(0).forEach((pronto) => pronto());
    this.soltarAgendados();
  }
  parar(estado: AudioContextState) {
    clearTimeout(this.ligando);
    this.ligando = undefined;
    this.andou = this.currentTime * 1000;
    this.state = estado;
    return Promise.resolve();
  }
  suspend() {
    tipoAoPausar.push(sessao.type);
    if (demoraParaPausar === 0) return this.parar('suspended');
    return new Promise<void>((pronto) => {
      this.pausando = setTimeout(() => {
        this.pausando = undefined;
        void this.parar('suspended');
        pronto();
        if (this.voltaDepois) this.ligando = setTimeout(() => this.ligar(), demoraParaLigar);
        this.voltaDepois = false;
      }, demoraParaPausar);
    });
  }
  close() {
    return this.parar('closed');
  }
  /** O relógio para, e o estado continua o mesmo. */
  travar() {
    this.andou = this.currentTime * 1000;
    this.travado = true;
    clearTimeout(this.ligando);
  }
  destravar() {
    this.desde = performance.now();
    this.travado = false;
    this.soltarAgendados();
  }
  private get anda() {
    return this.state === 'running' && !this.travado;
  }
  private soltarAgendados() {
    if (!this.anda) return;
    const saem = this.agendados.splice(0).filter(({ ligado }) => ligado);
    saem.forEach(() => sons.push(performance.now()));
  }
  createGain() {
    const no = {
      gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} },
      ligado: true,
      connect: (destino: object) => destino,
      disconnect() {
        no.ligado = false;
      },
    };
    return no;
  }
  createBufferSource() {
    let volume = { ligado: true };
    return {
      connect: (destino: { ligado: boolean }) => (volume = destino),
      addEventListener() {},
      stop() {},
      start: () => {
        // O som pedido no meio da pausa também fica preso.
        if (this.anda && this.pausando === undefined) sons.push(performance.now());
        else this.agendados.push(volume);
        this.volumes.push(volume);
      },
    };
  }
}

let tocador: Tocador;
let parar: () => void;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
  demoraParaLigar = 50;
  demoraParaPausar = 0;
  noGesto = false;
  audios = [];
  maisAbertos = 0;
  sons = [];
  tipoAoAbrir = [];
  tipoAoPausar = [];
  sessao = { type: 'auto' };
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  Object.defineProperty(navigator, 'audioSession', { value: sessao, configurable: true });
  Object.defineProperty(navigator, 'userActivation', {
    value: {
      get isActive() {
        return noGesto;
      },
    },
    configurable: true,
  });
  document.body.innerHTML = '<a href="#x">a</a><p>texto</p>';
  tocador = criarTocador({
    criarContexto: () => new AudioDoIphone() as unknown as AudioContext,
    gravar: () => Promise.resolve({} as AudioBuffer),
  });
  parar = ouvirPagina(tocador);
  tocador.preparar();
  await passar(0);
});
afterEach(() => {
  parar();
  Reflect.deleteProperty(navigator, 'userActivation');
  Reflect.deleteProperty(navigator, 'audioSession');
  Reflect.deleteProperty(navigator, 'maxTouchPoints');
  esconder(false);
  vi.useRealTimers();
});

const passar = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const ultimoAudio = () => audios.at(-1);

function avisar(seletor: string, nome: string, dados: object = {}) {
  const evento = Object.assign(new Event(nome, { bubbles: true }), dados);
  document.querySelector(seletor)?.dispatchEvent(evento);
}
const encostar = (seletor: string) => avisar(seletor, 'pointerdown', { pointerType: 'touch' });
/** O fim do toque e o clique, que é quando o navegador libera o áudio. */
function soltar(seletor: string) {
  noGesto = true;
  avisar(seletor, 'touchend');
  avisar(seletor, 'click');
  noGesto = false;
}
async function tocarEm(seletor: string) {
  encostar(seletor);
  await passar(80);
  soltar(seletor);
}
/** O fim do toque no botão do som. */
function desligarOuLigar() {
  noGesto = true;
  avisar('p', 'touchend');
  tocador.alternar();
  noGesto = false;
}
async function clicarComOMouse(seletor: string) {
  noGesto = true;
  avisar(seletor, 'pointerdown', { pointerType: 'mouse' });
  avisar(seletor, 'click');
  noGesto = false;
  await passar(0);
}
/** O fim de uma rolagem com o dedo: não vira clique nem libera o áudio. */
async function rolarComODedo() {
  encostar('p');
  await passar(200);
  avisar('p', 'touchend');
}
function esconder(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

it('R-22: encostar o dedo não abre o áudio; soltar abre, e o toque é ouvido', async () => {
  encostar('a');
  expect(audios).toHaveLength(0);
  await passar(80);
  soltar('a');
  await passar(50);
  expect(audios).toHaveLength(1);
  expect(sons).toHaveLength(1);
});

it('R-22: rolar com o dedo não abre o áudio', async () => {
  await rolarComODedo();
  expect(audios).toHaveLength(0);
});

it('R-22: o primeiro toque é ouvido também no aparelho que leva 0,8 segundo para ligar', async () => {
  demoraParaLigar = 800;
  await tocarEm('a');
  await passar(2_000);
  expect(sons).toHaveLength(1);
});

it('R-22: com o mouse, o prazo continua em 0,3 segundo também enquanto o áudio liga', async () => {
  demoraParaLigar = 400;
  await clicarComOMouse('a');
  await passar(2_000);
  expect(sons).toHaveLength(0);
});

it('R-22: o mouse depois do dedo volta ao prazo de 0,3 segundo', async () => {
  demoraParaLigar = 400;
  await rolarComODedo();
  await clicarComOMouse('a');
  await passar(2_000);
  expect(sons).toHaveLength(0);
});

it('R-22: o som que levaria mais de 1 segundo não sai', async () => {
  demoraParaLigar = 1_100;
  await tocarEm('a');
  await passar(3_000);
  expect(sons).toHaveLength(0);
});

it('R-22: o som que ainda espera o áudio não sai depois de outro toque, nem no vazio', async () => {
  demoraParaLigar = 800;
  await tocarEm('a');
  await passar(400);
  await tocarEm('p');
  await passar(3_000);
  expect(sons).toHaveLength(0);
});

it('R-22: de dois toques à espera do áudio, sai um som só', async () => {
  demoraParaLigar = 800;
  await tocarEm('a');
  await passar(300);
  await tocarEm('a');
  await passar(3_000);
  expect(sons).toHaveLength(1);
});

it('R-22: a interrupção que acaba com o toque seguinte não troca o áudio', async () => {
  await tocarEm('a');
  await passar(2_000);
  void ultimoAudio()?.parar('interrupted');
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(2);
  expect(audios).toHaveLength(1);
});

it('R-22: se a interrupção não acaba, o toque seguinte abre outro áudio e é ouvido', async () => {
  await tocarEm('a');
  await passar(2_000);
  void ultimoAudio()?.parar('interrupted');
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(2);
  expect(audios.map(({ state }) => state)).toEqual(['closed', 'running']);
});

it('R-22: o áudio que diz que toca com o relógio parado é trocado no toque seguinte', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(2);
  expect(audios.map(({ state }) => state)).toEqual(['closed', 'running']);
});

it('R-22: o som pedido com o relógio parado não sai quando ele volta', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(3_000);
  ultimoAudio()?.destravar();
  expect(sons).toHaveLength(1);
});

it('R-22: nem o som que outro apagou com o relógio parado sai quando ele volta', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await tocarEm('a');
  await passar(3_000);
  ultimoAudio()?.destravar();
  expect(sons).toHaveLength(1);
});

it('R-22: o som que está saindo não é cortado no meio', async () => {
  await tocarEm('a');
  await passar(500);
  expect(ultimoAudio()?.volumes).toMatchObject([{ ligado: true }]);
});

it('R-22: a segunda interrupção que não acaba também é resolvida no toque seguinte', async () => {
  await tocarEm('a');
  await passar(2_000);
  void ultimoAudio()?.parar('interrupted');
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(2_000);
  void ultimoAudio()?.parar('interrupted');
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(3);
});

it('R-22: o relógio parado é notado em meio segundo, e o toque seguinte já é ouvido', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(500);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(2);
});

// O iPhone pode dar a dois áudios da página a mesma saída, ainda parada.
it('R-22: na troca, o áudio preso é fechado antes de o novo abrir', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  expect(audios).toHaveLength(2);
  expect(maisAbertos).toBe(1);
});

it('R-22: a aba que volta antes de a pausa acontecer também volta com som', async () => {
  await tocarEm('a');
  await passar(2_000);
  demoraParaPausar = 30;
  esconder(true);
  esconder(false);
  await passar(500);
  expect(ultimoAudio()?.state).toBe('running');
});

it('R-22: o áudio que não volta com a aba é trocado já no primeiro toque', async () => {
  await tocarEm('a');
  await passar(2_000);
  esconder(true);
  ultimoAudio()?.travar();
  esconder(false);
  await passar(1_500);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(2);
});

it('R-22: voltar à aba não abre outro áudio, porque a volta não é um gesto', async () => {
  demoraParaLigar = 800;
  await tocarEm('a');
  await passar(100);
  esconder(true);
  await passar(5_000);
  esconder(false);
  expect(audios).toHaveLength(1);
});

it('R-22: o tempo com a aba escondida não conta como áudio preso', async () => {
  demoraParaLigar = 800;
  await tocarEm('a');
  await passar(100);
  esconder(true);
  await passar(5_000);
  esconder(false);
  await tocarEm('a');
  await passar(2_000);
  expect(sons).toHaveLength(1);
  expect(audios).toHaveLength(1);
});

// Decisão da pessoa em 2026-12-31: o som toca também no silencioso, e a música pode parar.
it('R-22: carregar a página, encostar e rolar não param a música', async () => {
  await rolarComODedo();
  expect(sessao.type).toBe('auto');
});

it('R-22: o toque pede o volume de mídia antes de abrir o áudio, e é ouvido', async () => {
  await tocarEm('a');
  await passar(500);
  expect(tipoAoAbrir).toEqual(['playback']);
  expect(sessao.type).toBe('playback');
  expect(sons).toHaveLength(1);
});

it('R-22: o aparelho que recusa o volume de mídia continua com som, também ao desligar', async () => {
  Object.defineProperty(sessao, 'type', {
    get: () => 'auto',
    set() {
      throw new DOMException('', 'InvalidStateError');
    },
  });
  await tocarEm('a');
  await passar(500);
  desligarOuLigar();
  await passar(3_000);
  expect(sons).toHaveLength(2);
  expect(ultimoAudio()?.state).toBe('suspended');
});

it('R-22: sem a sessão de áudio, o toque é ouvido, e desligar não pausa nada', async () => {
  Reflect.deleteProperty(navigator, 'audioSession');
  await tocarEm('a');
  await passar(500);
  desligarOuLigar();
  await passar(3_000);
  expect(sons).toHaveLength(2);
  expect(ultimoAudio()?.state).toBe('running');
});

it('R-22: no Safari do computador, que também tem a sessão, nada muda', async () => {
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true });
  await clicarComOMouse('a');
  await passar(500);
  expect(tipoAoAbrir).toEqual(['auto']);
  expect(sessao.type).toBe('auto');
  desligarOuLigar();
  await passar(3_000);
  expect(sons).toHaveLength(2);
  expect(ultimoAudio()?.state).toBe('running');
});

it('R-22: ligar o som durante a pausa de quem o desligou também é ouvido', async () => {
  demoraParaPausar = 30;
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(2_010);
  desligarOuLigar();
  await passar(0);
  // Pedido agora, o som começaria e pararia no meio.
  expect(ultimoAudio()?.volumes).toHaveLength(2);
  await passar(500);
  expect(sons).toHaveLength(3);
  expect(ultimoAudio()?.state).toBe('running');
  expect(sessao.type).toBe('playback');
  // Acabada a pausa, o som volta a sair na hora do toque.
  soltar('a');
  expect(sons).toHaveLength(4);
});

it('R-22: ligar durante a pausa também espera o aparelho lento, e é ouvido', async () => {
  demoraParaPausar = 30;
  demoraParaLigar = 600;
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(2_010);
  desligarOuLigar();
  await passar(1_000);
  expect(sons).toHaveLength(3);
});

it('R-22: desligar devolve o áudio do aparelho, depois do som de desligar', async () => {
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(600);
  expect(sons).toHaveLength(2);
  expect(ultimoAudio()?.state).toBe('running');
  await passar(2_000);
  expect(ultimoAudio()?.state).toBe('suspended');
  expect(tipoAoPausar).toEqual(['auto']);
});

it('R-22: desligar no primeiro toque, num aparelho lento, ainda faz o som inteiro', async () => {
  demoraParaLigar = 900;
  encostar('p');
  await passar(80);
  desligarOuLigar();
  await passar(900 + 550);
  expect(sons).toHaveLength(1);
  expect(ultimoAudio()?.state).toBe('running');
  await passar(1_000);
  expect(ultimoAudio()?.state).toBe('suspended');
});

it('R-22: ligar de novo pede o volume de mídia outra vez, e é ouvido no mesmo áudio', async () => {
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(10_000);
  desligarOuLigar();
  await passar(500);
  expect(sessao.type).toBe('playback');
  expect(sons).toHaveLength(3);
  expect(audios).toHaveLength(1);
});

it('R-22: desligar e ligar em seguida não deixa o áudio pausar', async () => {
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(500);
  desligarOuLigar();
  await passar(5_000);
  expect(ultimoAudio()?.state).toBe('running');
  expect(sessao.type).toBe('playback');
});

it('R-22: desligar de novo conta a espera do começo, e o último som sai inteiro', async () => {
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(900);
  desligarOuLigar();
  await passar(900);
  desligarOuLigar();
  await passar(600);
  expect(ultimoAudio()?.state).toBe('running');
  await passar(2_000);
  expect(ultimoAudio()?.state).toBe('suspended');
});

// Com um tipo escolhido, o WebKit segura a sessão mesmo com o áudio pausado.
it('R-22: a aba escondida devolve o áudio do aparelho antes de pausar', async () => {
  await tocarEm('a');
  await passar(2_000);
  esconder(true);
  expect(tipoAoPausar).toEqual(['auto']);
  expect(sessao.type).toBe('auto');
});

it('R-22: voltar à aba não para a música; o toque seguinte pede o volume de mídia e é ouvido', async () => {
  await tocarEm('a');
  await passar(2_000);
  esconder(true);
  await passar(5_000);
  esconder(false);
  await passar(500);
  expect(sessao.type).toBe('auto');
  await tocarEm('a');
  await passar(500);
  expect(sessao.type).toBe('playback');
  expect(sons).toHaveLength(2);
});

it('R-22: com o som desligado, tocar na página não para a música', async () => {
  await tocarEm('a');
  await passar(2_000);
  desligarOuLigar();
  await passar(3_000);
  await tocarEm('a');
  await passar(500);
  expect(sessao.type).toBe('auto');
  expect(ultimoAudio()?.state).toBe('suspended');
});

it('R-22: o áudio que prende de novo, depois de trocado, é trocado outra vez', async () => {
  await tocarEm('a');
  await passar(2_000);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(2_000);
  expect(audios).toHaveLength(2);
  ultimoAudio()?.travar();
  await tocarEm('a');
  await passar(1_500);
  await tocarEm('a');
  await passar(500);
  expect(audios).toHaveLength(3);
  expect(sons).toHaveLength(3);
});

it('R-22: o aparelho lento não tem o áudio trocado a cada toque, e acaba sendo ouvido', async () => {
  demoraParaLigar = 1_500;
  await tocarEm('a');
  await passar(1_120);
  await tocarEm('a');
  await passar(1_120);
  await tocarEm('a');
  await passar(1_120);
  expect(sons).toHaveLength(1);
});

it('R-22: toques espaçados usam o mesmo áudio enquanto ele anda', async () => {
  await tocarEm('a');
  await passar(5_000);
  await tocarEm('a');
  await passar(60_000);
  await tocarEm('a');
  await passar(500);
  expect(sons).toHaveLength(3);
  expect(audios).toHaveLength(1);
});
