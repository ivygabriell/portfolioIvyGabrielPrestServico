/**
 * O que "Pedir orçamento" faz: mostra o aviso ou abre o chat (SPEC.md, "Pedir orçamento").
 * R-02: enquanto for "aviso", o scripts/ambiente.mjs não deixa a versão de produção sair.
 */
export const ACAO: 'aviso' | 'chat' = 'aviso';

/** O sinal que o src/layout/Aviso.tsx espera. */
export const PEDIDO = 'pedir-orcamento';

/** O ponto único: todo botão chama só isto. O chat troca esta função e a ACAO, as duas juntas. */
export function pedirOrcamento() {
  // O menu do celular fica por cima de tudo e cobriria o aviso, venha o toque dele ou da página.
  document.querySelector<HTMLElement>('[popover]')?.hidePopover?.();
  dispatchEvent(new Event(PEDIDO));
}
