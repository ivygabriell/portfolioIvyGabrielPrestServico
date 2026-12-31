// As duas fotos da pessoa. O contrato de uso está em LEIA.md, nesta pasta.
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto, type Medidas } from './medidas.mjs';
import './fotos.css';

/** O mesmo endereço com a foto e com a silhueta: a página não sabe qual das duas o build pôs. */
const endereco = (medidas: Medidas, largura: number) => `/${arquivoDaFoto(medidas, largura)}`;

/**
 * A largura da foto no desenho: 68% do cartão, até 559 px, que tem a largura da tela menos 40 px; depois,
 * 96% do círculo, que tem até 440 px, e até 560 de 900 px em diante, menos em janela baixa. O navegador escolhe o arquivo antes de ler o CSS, e por isso ela é repetida
 * aqui.
 */
const LARGURA_NO_TOPO =
  '(max-width: 559px) calc(68vw - 27px), (max-width: 899px) min(71vw, 422px), min(36vw, 538px, calc(96vh - 221px))';

/** De perfil, no topo. Pode ser o maior elemento da abertura: vem primeiro. */
export function FotoDoTopo({ alt }: { alt: string }) {
  const { largura, altura, larguras } = FOTO_DO_TOPO;
  return (
    <img
      className="foto foto-do-topo"
      src={endereco(FOTO_DO_TOPO, largura)}
      srcSet={larguras.map((cada) => `${endereco(FOTO_DO_TOPO, cada)} ${cada}w`).join(', ')}
      sizes={LARGURA_NO_TOPO}
      width={largura}
      height={altura}
      fetchPriority="high"
      alt={alt}
      // A descrição é em português também na página em inglês.
      lang="pt-BR"
      draggable={false}
    />
  );
}

/** De frente, em Sobre mim. Só carrega perto da tela. */
export function FotoDeFrente({ alt }: { alt: string }) {
  const { largura, altura } = FOTO_DE_FRENTE;
  return (
    <img
      className="foto"
      src={endereco(FOTO_DE_FRENTE, largura)}
      width={largura}
      height={altura}
      loading="lazy"
      decoding="async"
      alt={alt}
      draggable={false}
    />
  );
}
