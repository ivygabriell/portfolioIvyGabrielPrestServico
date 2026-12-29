// O lugar da página quando "Como funciona" muda de altura (R-15). Ela sai baixa do build e cresce
// quando o script a liga: sem isto, quem está abaixo dela veria outra parte da página.

/**
 * Ao sair, anota a rolagem na própria entrada do histórico: não é cookie nem armazenamento, e some
 * com a aba. São três avisos porque nenhum serve sempre: ao recarregar no Chromium, o pagehide chega
 * depois de o histórico ser lido; o Safari do iPhone não dá o beforeunload; e o celular pode
 * descartar uma aba escondida sem avisar.
 *
 * Só anota com a seção rolando. Parada, a página é mais baixa, e a posição levaria a outro lugar: aí
 * apaga a anotação antiga.
 */
export function anotarRolagemAoSair(secao: Element, signal: AbortSignal) {
  const anotar = () => {
    const { rolagem: antiga, ...estado } = (history.state ?? {}) as { rolagem?: number };
    if (secao.hasAttribute('data-rolando'))
      history.replaceState({ ...estado, rolagem: scrollY }, '');
    else if (antiga !== undefined) history.replaceState(estado, '');
  };
  const seEscondeu = () => {
    if (document.hidden) anotar();
  };
  addEventListener('beforeunload', anotar, { signal });
  addEventListener('pagehide', anotar, { signal });
  document.addEventListener('visibilitychange', seEscondeu, { signal });
}

/** A rolagem anotada, se a página foi recarregada ou aberta pelo histórico. */
export function rolagemAnotada(): number | undefined {
  const { rolagem } = (history.state ?? {}) as { rolagem?: unknown };
  return typeof rolagem === 'number' ? rolagem : undefined;
}

const rolarPor = (top: number) => scrollBy({ top, behavior: 'instant' });

/**
 * Se a rolagem de agora é a que o navegador repôs. A anotada conta a seção já alta: na página ainda
 * baixa, ela vai só até o fim, ou espera a página carregar. Outro valor é de quem já rolou.
 */
function foiReposta(anotada: number) {
  const fim = document.documentElement.scrollHeight - innerHeight;
  return scrollY === 0 || Math.abs(scrollY - Math.min(anotada, fim)) < 2;
}

/** Se a pessoa está dentro da seção: ela já passou do alto da tela, e ainda cobre metade dela. */
export function estaDentro(secao: Element) {
  const { top, bottom } = secao.getBoundingClientRect();
  return top <= 0 && bottom >= innerHeight / 2;
}

/**
 * Lembra o que a pessoa está vendo antes de a altura da seção mudar. O que devolve se chama depois, e
 * repõe a página no lugar. O Safari não segura a rolagem sozinho, e quem abre um link para uma seção
 * de baixo pararia no meio desta.
 */
export function segurarPagina(secao: Element, anotada?: number) {
  const antes = secao.getBoundingClientRect();
  const volta = anotada !== undefined && foiReposta(anotada) ? anotada : undefined;
  return () => {
    if (volta !== undefined) return scrollTo({ top: volta, behavior: 'instant' });
    if (antes.bottom >= innerHeight / 2) return;
    rolarPor(secao.getBoundingClientRect().bottom - antes.bottom);
  };
}

/** Leva ao começo da seção: ela encolheu com a pessoa dentro. */
export const voltarAoComeco = (secao: Element) => rolarPor(secao.getBoundingClientRect().top);
