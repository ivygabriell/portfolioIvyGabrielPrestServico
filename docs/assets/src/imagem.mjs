// Grava um PNG leve, com até 256 cores. O check:privado lê também os bytes comprimidos, e por acaso
// eles podem parecer um preço ou um telefone: aí a mesma imagem é comprimida de outro jeito.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { acharNoTexto, textoDe } from '../../../scripts/regras-de-dados-privados.mjs';

export async function gravarPng(arquivo, captura) {
  for (const compressionLevel of [9, 8, 7, 6]) {
    const bytes = await sharp(captura)
      .png({ palette: true, quality: 95, effort: 7, compressionLevel })
      .toBuffer();
    if (acharNoTexto(textoDe(bytes), []).length > 0) continue;
    writeFileSync(arquivo, bytes);
    return;
  }
  throw new Error(`${arquivo}: o check:privado acusaria toda versão desta imagem.`);
}
