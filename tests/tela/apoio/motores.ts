const MOTORES = ['chromium', 'firefox', 'webkit'] as const;

/**
 * A marca do teste que espera um som sair. A imagem do CI não tem servidor de áudio, e sem ele o
 * resume() do Firefox nunca se cumpre: medido em 2026-12-29, com cinco combinações de preferências.
 * O Chromium e o WebKit medem ali mesmo, e o R-22 só pede os dois.
 */
export const SAIDA_DE_AUDIO = '@saida-de-audio';

/**
 * A marca do teste que liga o escurecimento automático dos sites. Só o Chromium tem essa opção, e quem
 * a liga é o protocolo dele.
 */
export const ESCURECE_SOZINHO = '@escurece-sozinho';

/** O que um motor não tem como rodar. */
export const foraDoMotor = (motor: (typeof MOTORES)[number]) =>
  [
    ...(motor === 'firefox' ? [SAIDA_DE_AUDIO] : []),
    ...(motor === 'chromium' ? [] : [ESCURECE_SOZINHO]),
  ].map((marca) => new RegExp(marca));

/** Todos os motores ou só o pedido. Um nome errado é erro, e não uma execução vazia. */
export function escolherMotores(pedido: string | undefined) {
  const motores = MOTORES.filter((motor) => pedido === undefined || motor === pedido);
  if (motores.length === 0)
    throw new Error(`TELA_MOTOR=${pedido} não existe: use ${MOTORES.join(', ')}.`);
  return motores;
}
