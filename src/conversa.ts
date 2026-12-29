/** O sinal que o src/layout/Aviso.tsx espera. */
export const PEDIDO = 'comecar-conversa';
/** Quanto o aviso fica à vista, em milissegundos. */
export const DURACAO_DO_AVISO = 2800;

const ACOES = {
  aviso: () => dispatchEvent(new Event(PEDIDO)),
};

/**
 * O que "Pedir orçamento" faz: uma das ACOES (SPEC.md, "Pedir orçamento"). O chat entra com a
 * função dele ali, e só então o tipo aceita 'chat'.
 * R-02: enquanto for "aviso", o scripts/ambiente.mjs não deixa a versão de produção sair.
 */
export const ACAO: keyof typeof ACOES = 'aviso';

/** O ponto único: todo botão chama só isto. */
export function comecarConversa() {
  // O menu do celular fica por cima de tudo e cobriria o aviso, venha o toque dele ou da página.
  document.querySelector<HTMLElement>('[popover]')?.hidePopover?.();
  ACOES[ACAO]();
}
