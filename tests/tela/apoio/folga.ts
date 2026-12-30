/**
 * Quanto a largura das letras pode variar, para mais e para menos, sem um texto mudar de linha. No
 * Linux do CI elas são até 2,5% mais largas que no Mac, onde a largura de cada texto é escolhida. No
 * Linux, essa diferença já está na medida, e fica só a margem do arredondamento.
 */
export const FOLGA = process.platform === 'linux' ? 0.005 : 0.025;
