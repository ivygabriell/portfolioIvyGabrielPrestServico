// Uma página só de teste, com os aparelhos no estilo do site. Nenhum build a inclui: quem a gera e
// serve é o bancada.ts. O exemplo do contrato (src/aparelhos/LEIA.md) fica embaixo, longe do começo.
import { useState } from 'react';
import { Ilha } from '../../../src/aparelhos/Ilha';
import { Notebook, Quadro } from '../../../src/aparelhos/molduras';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import { ExemploDeTela } from './exemplo-de-tela';
import './pagina-dos-aparelhos.css';

export function Pagina() {
  const [cliques, contar] = useState(0);
  return (
    <Documento textos={pt}>
      <main>
        <h1>Bancada dos aparelhos</h1>
        {/* Como numa seção: quem recebe o clique é o botão, e o desenho fica por cima dele. */}
        <button className="bancada-botao" onClick={() => contar(cliques + 1)}>
          {cliques} cliques
          <Ilha>
            {import.meta.env.SSR && (
              <Quadro className="quadro-notebook">
                <Notebook>Tela do botão</Notebook>
              </Quadro>
            )}
          </Ilha>
        </button>
        <div className="bancada-longe" />
        <div className="bancada-fim">
          <Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
        </div>
      </main>
    </Documento>
  );
}
