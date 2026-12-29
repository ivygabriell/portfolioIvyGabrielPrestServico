import { createContext } from 'react';

/** O sinal que o src/layout/Aviso.tsx espera. */
export const PEDIDO = 'comecar-conversa';
/** Quanto o aviso fica à vista, em milissegundos. */
export const DURACAO_DO_AVISO = 2800;

const WHATSAPP = 'https://wa.me/';

/**
 * O link que abre o WhatsApp com a mensagem pronta. O número vem só com os dígitos, do
 * scripts/ambiente.mjs.
 * https://faq.whatsapp.com/5913398998672934
 */
export function linkDaConversa(numero: string, mensagem: string): string {
  const link = new URL(WHATSAPP);
  link.pathname = numero;
  link.searchParams.set('text', mensagem);
  // O WhatsApp documenta o espaço como %20. Um "+" escrito na mensagem já virou %2B.
  link.search = link.search.replaceAll('+', '%20');
  return link.href;
}

/** O link que o build pôs no HTML pronto: o navegador não recebe o número de outro jeito. */
export const lerLink = (pagina: Document) =>
  pagina.querySelector(`a[href^="${WHATSAPP}"]`)?.getAttribute('href') ?? undefined;

/** O ponto único: o link de toda ação principal da página. Sem ele, elas mostram o aviso. */
export const LinkDaConversa = createContext<string | undefined>(undefined);

/** O menu do celular fica por cima de tudo e cobriria o aviso, venha o toque dele ou da página. */
export function fecharMenu() {
  document.querySelector<HTMLElement>('[popover]')?.hidePopover?.();
}

export function pedirAviso() {
  fecharMenu();
  dispatchEvent(new Event(PEDIDO));
}
