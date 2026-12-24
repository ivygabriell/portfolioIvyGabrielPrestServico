const MOTORES = ['chromium', 'firefox', 'webkit'] as const;

/** Todos os motores ou só o pedido. Um nome errado é erro, e não uma execução vazia. */
export function escolherMotores(pedido: string | undefined) {
  const motores = MOTORES.filter((motor) => pedido === undefined || motor === pedido);
  if (motores.length === 0)
    throw new Error(`TELA_MOTOR=${pedido} não existe: use ${MOTORES.join(', ')}.`);
  return motores;
}
