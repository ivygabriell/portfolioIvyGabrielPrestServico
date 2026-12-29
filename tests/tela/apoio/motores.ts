const MOTORES = ['chromium', 'firefox', 'webkit'] as const;

/**
 * A marca do teste que espera um som sair. A imagem do CI não tem saída de áudio: nela, o resume()
 * do Firefox nunca se cumpre, com qualquer preferência dele, e o do Chromium e o do WebKit, sim. O
 * R-22 pede a medida nesses dois.
 */
export const SAIDA_DE_AUDIO = '@saida-de-audio';

/** O que um motor não tem como rodar. */
export const foraDoMotor = (motor: (typeof MOTORES)[number]) =>
  motor === 'firefox' ? [new RegExp(SAIDA_DE_AUDIO)] : [];

/** Todos os motores ou só o pedido. Um nome errado é erro, e não uma execução vazia. */
export function escolherMotores(pedido: string | undefined) {
  const motores = MOTORES.filter((motor) => pedido === undefined || motor === pedido);
  if (motores.length === 0)
    throw new Error(`TELA_MOTOR=${pedido} não existe: use ${MOTORES.join(', ')}.`);
  return motores;
}
