// O mapa da fita: onde começa cada som. Quem grava e quem toca leem daqui.

/** Quantas notas cada som tem. A posição do elemento na página escolhe a nota. */
const NOTAS = {
  passo: 1,
  comeca: 1,
  abre: 1,
  fecha: 1,
  escuro: 1,
  claro: 1,
  servico: 5,
  frase: 5,
  duvida: 5,
  etapa: 4,
  aba: 5,
  trabalho: 1,
  bot: 1,
  liga: 1,
  desliga: 1,
} as const;

export type Som = keyof typeof NOTAS;

export interface Trecho {
  som: Som;
  nota: number;
}

/** Quanto dura o lugar de cada som na fita, em segundos. O R-22 aceita até 0,6. */
export const DURACAO = 0.55;

/** Todos os trechos, na ordem da fita. */
export const TRECHOS: Trecho[] = (Object.keys(NOTAS) as Som[]).flatMap((som) =>
  Array.from({ length: NOTAS[som] }, (_, nota) => ({ som, nota })),
);

/** O trecho de um som. Depois da última nota, volta à primeira. */
export const trechoDe = (som: Som, posicao: number): Trecho => ({
  som,
  nota: posicao % NOTAS[som],
});

/** Onde o trecho começa na fita inteira, em segundos. */
export const inicioNaFita = ({ som, nota }: Trecho) =>
  TRECHOS.findIndex((trecho) => trecho.som === som && trecho.nota === nota) * DURACAO;

export const eSom = (nome: string): nome is Som => Object.hasOwn(NOTAS, nome);
