// A sessão de áudio do aparelho (R-22). Só o Safari a tem: https://www.w3.org/TR/audio-session/
declare global {
  interface Navigator {
    readonly audioSession?: { type: string };
  }
}

/** Só onde há toque: o Safari do computador também a tem, e lá o som não muda. */
export const temSessao = () => navigator.audioSession !== undefined && navigator.maxTouchPoints > 0;

/**
 * "playback" é o volume de mídia: toca também no silencioso, e a música de outro aplicativo para.
 * "auto" devolve a escolha ao aparelho, e a música pode voltar.
 */
export function pedirSessao(tipo: 'playback' | 'auto') {
  try {
    if (temSessao() && navigator.audioSession) navigator.audioSession.type = tipo;
  } catch {
    // O aparelho recusou: o som segue como ele deixar.
  }
}
