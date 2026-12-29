// Desenha as silhuetas em public/, no lugar das fotos: node scripts/silhuetas.mjs. Só se roda à mão,
// quando o desenho ou uma largura muda; depois, atualize o scripts/binarios-conhecidos.txt.
// São figuras inventadas: nenhuma foi traçada por cima de uma foto. O preenchimento claro aparece nas
// cores da marca e no tema escuro; o contorno, no tema claro.
import sharp from 'sharp';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto } from '../src/fotos/medidas.mjs';

// O queixo fica onde o das fotos fica: a 690 px do alto na do topo e a 543 px na de frente.
const DESENHOS = [
  {
    medidas: FOTO_DO_TOPO,
    // De perfil, virada para a esquerda, onde está a frase.
    forma:
      'M455 50C625 50 725 165 725 330C725 440 685 510 645 575C625 610 625 655 650 700C720 740 812 800 832 990H110C130 880 215 815 330 780C362 768 372 740 368 706C330 712 262 716 236 690C212 664 236 640 226 616C214 600 214 588 228 576C212 562 214 544 222 528C190 522 166 508 176 484C196 440 214 410 210 362C196 170 300 50 455 50Z',
  },
  {
    medidas: FOTO_DE_FRENTE,
    forma:
      'M378 22C520 22 598 130 594 270C590 420 500 543 458 543C456 566 470 582 500 590C600 606 690 620 716 680H40C66 620 156 606 256 590C286 582 300 566 298 543C256 543 166 420 162 270C158 130 236 22 378 22Z',
  },
];

for (const { medidas, forma } of DESENHOS) {
  const { largura, altura, larguras } = medidas;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}"><path d="${forma}" fill="#efe6da" stroke="#655a51" stroke-width="8"/></svg>`;
  for (const width of larguras)
    await sharp(Buffer.from(svg))
      .resize({ width })
      .webp({ lossless: true })
      .toFile(`public/${arquivoDaFoto(medidas, width)}`);
}
