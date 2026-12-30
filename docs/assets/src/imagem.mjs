// Grava as imagens leves e sem alarme falso. O check:privado lê também os bytes comprimidos, e por
// acaso eles podem parecer um preço, um telefone ou um e-mail: aí a mesma imagem é comprimida de outro
// jeito. Só os bytes mudam de uma tentativa para a outra, nunca o que se vê.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { acharNoTexto, textoDe } from '../../../scripts/regras-de-dados-privados.mjs';

/** Grava a primeira tentativa que o check:privado aceitaria. */
export async function gravarSemAlarme(arquivo, tentativas, comprimir) {
  for (const tentativa of tentativas) {
    const bytes = await comprimir(tentativa);
    if (acharNoTexto(textoDe(bytes), []).length > 0) continue;
    writeFileSync(arquivo, bytes);
    return;
  }
  throw new Error(`${arquivo}: o check:privado acusaria toda versão desta imagem.`);
}

/** Um PNG com até 256 cores. */
export const gravarPng = (arquivo, captura) =>
  gravarSemAlarme(arquivo, [9, 8, 7, 6], (compressionLevel) =>
    sharp(captura).png({ palette: true, quality: 95, effort: 7, compressionLevel }).toBuffer(),
  );
