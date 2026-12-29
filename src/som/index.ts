import { ouvirPagina } from './ouvinte';
import { criarTocador } from './tocador';

/** O tocador da página. Criá-lo não abre o áudio nem grava a fita. */
export const tocador = criarTocador({
  criarContexto: () => ('AudioContext' in window ? new AudioContext() : undefined),
  // Fora do JavaScript da abertura: só a gravação usa os instrumentos.
  gravar: async (trechos) => (await import('./fita')).gravarFita(trechos),
});

/** Quanto esperar depois do carregamento no Safari, que não avisa quando a página está ociosa. */
const FOLGA = 300;

/** Liga os sons, e grava a fita quando a página acabar de carregar e não tiver o que fazer. */
export function ligarSom() {
  ouvirPagina(tocador);
  const gravar = () => void tocador.preparar();
  const agendar = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(gravar);
    else setTimeout(gravar, FOLGA);
  };
  if (document.readyState === 'complete') agendar();
  else addEventListener('load', agendar, { once: true });
}
