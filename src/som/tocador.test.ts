// @vitest-environment jsdom
// O tocador (R-22), com um áudio falso: o jsdom não tem Web Audio. O som de verdade é medido em
// tests/tela/som.spec.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { criarTocador, type Tocador } from './tocador';
import { TRECHOS, type Trecho } from './trechos';

/** Um trecho da fita que o tocador mandou sair, e quando ele o apagou. */
interface Saida {
  inicio: number;
  trecho: number;
  duracao: number;
  fita?: unknown;
  fim?: number;
  /** Para que volume ele foi, e em que instante chegou lá. */
  rampas: [volume: number, quando: number][];
  acabar: () => void;
  ligada: boolean;
}

class ContextoFalso {
  state: AudioContextState = 'suspended';
  currentTime = 10;
  destination = {};
  saidas: Saida[] = [];
  /** Sem a permissão do navegador, o resume fica esperando. */
  liberado = true;
  /** O navegador responde ao resume com um erro. */
  recusado = false;
  /** Os volumes ligados à saída do computador. */
  naSaida: { gain: { value: number } }[] = [];
  private esperando: (() => void)[] = [];

  resume() {
    if (this.recusado) return Promise.reject(new DOMException('', 'NotAllowedError'));
    if (this.liberado) this.state = 'running';
    return this.liberado
      ? Promise.resolve()
      : new Promise<void>((pronto) => this.esperando.push(pronto));
  }
  liberar() {
    this.liberado = true;
    this.state = 'running';
    this.esperando.splice(0).forEach((pronto) => pronto());
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  createGain() {
    const no = {
      gain: {
        value: 1,
        setValueAtTime() {},
        linearRampToValueAtTime(volume: number, quando: number) {
          no.saida?.rampas.push([volume, quando]);
        },
      },
      saida: undefined as Saida | undefined,
      connect: (destino: object) => {
        if (destino === this.destination) this.naSaida.push(no);
        return destino;
      },
      disconnect() {
        if (no.saida) no.saida.ligada = false;
      },
    };
    return no;
  }
  createBufferSource() {
    const saida: Saida = {
      inicio: 0,
      trecho: 0,
      duracao: 0,
      rampas: [],
      acabar: () => {},
      ligada: true,
    };
    return {
      set buffer(fita: unknown) {
        saida.fita = fita;
      },
      connect: (volume: { saida?: Saida }) => {
        volume.saida = saida;
        return volume;
      },
      addEventListener: (_: string, aoAcabar: () => void) => (saida.acabar = aoAcabar),
      start: (inicio: number, trecho: number, duracao: number) => {
        Object.assign(saida, { inicio, trecho, duracao });
        this.saidas.push(saida);
      },
      stop: (fim: number) => {
        saida.fim = fim;
      },
    };
  }
}

/** O que o tocador mandou gravar, e que o teste entrega quando quer. */
interface Gravacao {
  trechos: Trecho[];
  entregar: () => void;
}
const eAFita = ({ trechos }: Gravacao) => trechos.length === TRECHOS.length;
let contexto: ContextoFalso;
let criados: number;
let tocador: Tocador;
let gravacoes: Gravacao[];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance'] });
  contexto = new ContextoFalso();
  criados = 0;
  gravacoes = [];
  tocador = criarTocador({
    criarContexto: () => {
      criados += 1;
      return contexto as unknown as AudioContext;
    },
    gravar: (trechos) =>
      new Promise((pronta) => {
        const fita = trechos as unknown as AudioBuffer;
        gravacoes.push({ trechos, entregar: () => pronta(fita) });
      }),
  });
});
afterEach(() => {
  esconder(false);
  vi.useRealTimers();
});

/** Deixa as promessas já cumpridas andarem. */
const assentar = async () => {
  for (let vez = 0; vez < 10; vez += 1) await Promise.resolve();
};
async function comFita() {
  tocador.preparar();
  gravacoes.find(eAFita)?.entregar();
  await assentar();
}
function esconder(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
}

it('R-22: preparar grava a fita uma vez só, sem abrir o áudio', async () => {
  await comFita();
  tocador.preparar();
  expect(gravacoes).toHaveLength(1);
  expect(criados).toBe(0);
});

it('R-22: o primeiro toque da visita já sai, mesmo com o áudio ainda parado', async () => {
  await comFita();
  contexto.liberado = false;
  tocador.tocar('comeca');
  await assentar();
  contexto.liberar();
  await assentar();
  expect(contexto.saidas).toMatchObject([{ trecho: expect.closeTo(0.55) }]);
});

it('R-22: os sons saem no volume aprovado, 0,42', async () => {
  await comFita();
  tocador.tocar('passo');
  expect(contexto.naSaida).toMatchObject([{ gain: { value: 0.42 } }]);
});

it('R-22: se o navegador recusa o áudio, o toque é mudo, e o seguinte sai', async () => {
  await comFita();
  contexto.recusado = true;
  tocador.tocar('abre');
  await assentar();
  expect(contexto.saidas).toHaveLength(0);
  contexto.recusado = false;
  tocador.tocar('fecha');
  await assentar();
  expect(contexto.saidas).toMatchObject([{ trecho: expect.closeTo(1.65) }]);
});

it('R-22: um toque antes de a fita ficar pronta grava só o trecho dele, e sai', async () => {
  tocador.tocar('servico', 6);
  const curta = gravacoes.find((gravacao) => !eAFita(gravacao));
  expect(curta?.trechos).toEqual([{ som: 'servico', nota: 1 }]);
  vi.advanceTimersByTime(290);
  curta?.entregar();
  await assentar();
  expect(contexto.saidas).toMatchObject([{ fita: curta?.trechos, trecho: 0 }]);
});

it('R-22: com a fita pronta, nenhum toque grava de novo', async () => {
  await comFita();
  tocador.tocar('servico', 1);
  await assentar();
  tocador.tocar('servico', 2);
  expect(gravacoes).toHaveLength(1);
  expect(contexto.saidas).toHaveLength(2);
});

it('R-22: o som que não saiu em 0,3 segundo não sai atrasado', async () => {
  tocador.tocar('passo');
  vi.advanceTimersByTime(310);
  gravacoes.forEach(({ entregar }) => entregar());
  await assentar();
  expect(contexto.saidas).toHaveLength(0);
});

it('R-22: o áudio que trava a página ao abrir não faz o primeiro toque perder o prazo', async () => {
  const lento = criarTocador({
    criarContexto: () => {
      vi.advanceTimersByTime(400);
      return contexto as unknown as AudioContext;
    },
    gravar: () => Promise.resolve({} as AudioBuffer),
  });
  lento.tocar('passo');
  await assentar();
  expect(contexto.saidas).toHaveLength(1);
});

it('R-22: de dois toques à espera do áudio, só sai o último', async () => {
  await comFita();
  contexto.liberado = false;
  tocador.tocar('abre');
  tocador.tocar('fecha');
  contexto.liberar();
  await assentar();
  expect(contexto.saidas).toMatchObject([{ trecho: expect.closeTo(1.65) }]);
});

it('R-22: um som novo apaga o anterior em até 30 milésimos', async () => {
  await comFita();
  tocador.tocar('servico', 0);
  await assentar();
  contexto.currentTime = 10.1;
  tocador.tocar('servico', 1);
  const [primeiro, segundo] = contexto.saidas;
  expect(primeiro?.fim).toBeLessThanOrEqual((segundo?.inicio ?? 0) + 0.03);
  expect(segundo?.fim).toBeUndefined();
});

it('R-22: o som apagado vai a zero antes de parar, para não estalar', async () => {
  await comFita();
  tocador.tocar('servico', 0);
  await assentar();
  contexto.currentTime = 10.1;
  tocador.tocar('servico', 1);
  const [primeiro] = contexto.saidas;
  expect(primeiro?.fim).toBeGreaterThan(10.1);
  expect(primeiro?.rampas).toEqual([[0, primeiro?.fim]]);
});

it('R-22: o fim atrasado do primeiro som não impede o terceiro de apagar o segundo', async () => {
  await comFita();
  tocador.tocar('servico', 0);
  await assentar();
  tocador.tocar('servico', 1);
  const [primeiro, segundo] = contexto.saidas;
  primeiro?.acabar();
  contexto.currentTime = 10.1;
  tocador.tocar('servico', 2);
  expect(segundo?.fim).toBeCloseTo(10.125);
});

it('R-22: o som que já acabou é solto, e o seguinte não tem o que apagar', async () => {
  await comFita();
  tocador.tocar('passo');
  await assentar();
  const [primeiro] = contexto.saidas;
  primeiro?.acabar();
  tocador.tocar('passo');
  expect(primeiro).toMatchObject({ ligada: false });
  expect(primeiro?.fim).toBeUndefined();
});

it('R-22: cada posição tem o seu trecho, e depois da última volta à primeira', async () => {
  await comFita();
  for (const posicao of [0, 1, 4, 5]) tocador.tocar('servico', posicao);
  await assentar();
  tocador.tocar('servico', 0);
  tocador.tocar('servico', 1);
  tocador.tocar('servico', 5);
  const [primeira, segunda, sexta] = contexto.saidas.slice(-3).map(({ trecho }) => trecho);
  expect(segunda).not.toBe(primeira);
  expect(sexta).toBe(primeira);
});

it('R-22: nenhum som passa de 0,6 segundo', async () => {
  await comFita();
  tocador.tocar('comeca');
  await assentar();
  expect(contexto.saidas[0]?.duracao).toBeLessThanOrEqual(0.6);
});

it('R-22: desligar faz o som de desligar, e depois nada mais sai', async () => {
  await comFita();
  tocador.alternar();
  await assentar();
  expect(tocador.ligado()).toBe(false);
  expect(contexto.saidas).toHaveLength(1);
  tocador.tocar('passo');
  await assentar();
  expect(contexto.saidas).toHaveLength(1);
});

it('R-22: ligar de novo já faz som, e avisa quem acompanha', async () => {
  await comFita();
  const estados: boolean[] = [];
  const parar = tocador.acompanhar(() => estados.push(tocador.ligado()));
  tocador.alternar();
  tocador.alternar();
  parar();
  tocador.alternar();
  await assentar();
  expect(estados).toEqual([false, true]);
});

it('R-22: desligar e ligar fazem cada um o seu som', async () => {
  await comFita();
  tocador.alternar();
  await assentar();
  tocador.alternar();
  expect(contexto.saidas).toMatchObject([
    { trecho: expect.closeTo(18.15) },
    { trecho: expect.closeTo(17.6) },
  ]);
});

it('R-22: desligado, um toque qualquer não abre o áudio', () => {
  tocador.alternar();
  const antes = criados;
  contexto.state = 'suspended';
  tocador.acordar();
  expect(criados).toBe(antes);
  expect(contexto.state).toBe('suspended');
});

it('R-22: com a aba escondida o áudio para, e volta com ela', async () => {
  await comFita();
  tocador.tocar('passo');
  await assentar();
  esconder(true);
  tocador.conferirAba();
  expect(contexto.state).toBe('suspended');
  esconder(false);
  tocador.conferirAba();
  expect(contexto.state).toBe('running');
});

it('R-22: com o som desligado, voltar à aba não religa o áudio', async () => {
  await comFita();
  tocador.alternar();
  await assentar();
  esconder(true);
  tocador.conferirAba();
  esconder(false);
  tocador.conferirAba();
  expect(contexto.state).toBe('suspended');
  tocador.alternar();
  expect(contexto.state).toBe('running');
});

// No Firefox, sair da página recusa o que o áudio ainda estava fazendo.
it('R-22: sair da página depois de um toque não deixa erro solto', async () => {
  const soltos: unknown[] = [];
  const anotar = (motivo: unknown) => soltos.push(motivo);
  process.on('unhandledRejection', anotar);
  contexto.suspend = () =>
    Promise.reject(new DOMException('Navigated away from page', 'InvalidStateError'));
  tocador.tocar('passo');
  esconder(true);
  tocador.conferirAba();
  await new Promise((pronto) => setTimeout(pronto, 0));
  process.off('unhandledRejection', anotar);
  expect(soltos).toEqual([]);
});

it('R-22: o som cortado pela troca de aba não termina na volta', async () => {
  await comFita();
  tocador.tocar('passo');
  await assentar();
  esconder(true);
  tocador.conferirAba();
  expect(contexto.saidas[0]?.ligada).toBe(false);
});

it('R-22: o toque à espera do áudio não sai depois de a aba se esconder', async () => {
  await comFita();
  contexto.liberado = false;
  tocador.tocar('passo');
  esconder(true);
  tocador.conferirAba();
  contexto.liberar();
  await assentar();
  expect(contexto.saidas).toHaveLength(0);
});

it('R-22: voltar à aba sem ter tocado em nada não abre o áudio', () => {
  tocador.conferirAba();
  expect(criados).toBe(0);
});

it('R-22: sem suporte a áudio, ou se a gravação falhar, o toque é mudo e sem erro', async () => {
  const semAudio = criarTocador({
    criarContexto: () => undefined,
    gravar: () => Promise.reject(new Error('sem áudio')),
  });
  semAudio.tocar('passo');
  semAudio.alternar();
  await assentar();
  expect(semAudio.ligado()).toBe(false);
});
