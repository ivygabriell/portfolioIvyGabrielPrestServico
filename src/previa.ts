import { createContext } from 'react';

/**
 * Se esta é a prévia, que mostra o que ainda falta para publicar. Sem ninguém dizer, vale a produção,
 * que esconde. O build diz pela versão, e o navegador lê a marca que o HTML pronto traz.
 */
export const Previa = createContext(false);

export const lerPrevia = (pagina: Document) => pagina.querySelector('[data-previa]') !== null;
