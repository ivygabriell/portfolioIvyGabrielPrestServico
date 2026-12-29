// Uma página só de teste, com os aparelhos no estilo do site. Nenhum build a inclui: quem a gera e
// serve é o bancada.ts. Toda tela da lista entra sozinha, nas duas línguas. Os exemplos do contrato
// (src/aparelhos/LEIA.md) ficam embaixo, longe do começo.
import { useState } from 'react';
import { Aparelho } from '../../../src/aparelhos/Aparelho';
import { Ilha } from '../../../src/aparelhos/Ilha';
import { TELAS, type NomeDaTela } from '../../../src/aparelhos/telas';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import { ExemploDeTela } from './exemplo-de-tela';
import { ExemploDeTroca } from './exemplo-de-troca';
import './pagina-dos-aparelhos.css';

// No navegador, a lista vem do HTML: importada, ela levaria os desenhos ao JavaScript.
const NOMES = (
  import.meta.env.SSR
    ? Object.keys(TELAS)
    : document.querySelector('main')?.dataset.telas?.split(' ')
) as NomeDaTela[];

export function Pagina() {
  const [cliques, contar] = useState(0);
  return (
    <Documento textos={pt}>
      <main data-telas={NOMES.join(' ')}>
        <h1>Bancada dos aparelhos</h1>
        {/* Como numa seção: quem recebe o clique é o botão, e o desenho fica por cima dele. */}
        <button className="bancada-botao" onClick={() => contar(cliques + 1)}>
          {cliques} cliques
          <Aparelho tela="ia" idioma="pt-BR" />
        </button>
        {NOMES.map((tela) => (
          <div className="bancada-tela" key={tela}>
            <Aparelho tela={tela} idioma="pt-BR" />
            <Aparelho tela={tela} idioma="en" />
          </div>
        ))}
        <ExemploDeTroca idioma="pt-BR" />
        <div className="bancada-longe" />
        <div className="bancada-fim">
          <Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
        </div>
      </main>
    </Documento>
  );
}
