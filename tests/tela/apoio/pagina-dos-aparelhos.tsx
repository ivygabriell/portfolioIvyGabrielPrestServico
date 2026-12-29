// Uma página só de teste, com os aparelhos no estilo do site. Nenhum build a inclui: quem a gera e
// serve é o bancada.ts. Toda tela da lista entra sozinha, nas duas línguas, a não ser que o teste peça
// só algumas.
import { useState } from 'react';
import { Aparelho } from '../../../src/aparelhos/Aparelho';
import { TELAS, type NomeDaTela } from '../../../src/aparelhos/telas';
import { BotaoDeTema } from '../../../src/layout/BotaoDeTema';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import './pagina-dos-aparelhos.css';

// No navegador, a lista vem do HTML: importada, ela levaria os desenhos ao JavaScript.
const NOMES = (
  import.meta.env.SSR
    ? Object.keys(TELAS)
    : document.querySelector('main')?.dataset.telas?.split(' ')
) as NomeDaTela[];

export function Pagina({ telas = NOMES }: { telas?: NomeDaTela[] }) {
  const [cliques, contar] = useState(0);
  return (
    <Documento textos={pt}>
      <header>
        <BotaoDeTema nome={pt.temaEscuro} />
      </header>
      <main data-telas={telas.join(' ')}>
        <h1>Bancada dos aparelhos</h1>
        {/* Como numa seção: quem recebe o clique é o botão, e o desenho fica por cima dele. */}
        <button className="bancada-botao" onClick={() => contar(cliques + 1)}>
          {cliques} cliques
          <Aparelho tela="ia" idioma="pt-BR" />
        </button>
        {telas.map((tela) => (
          <div className="bancada-tela" key={tela}>
            <Aparelho tela={tela} idioma="pt-BR" />
            <Aparelho tela={tela} idioma="en" />
          </div>
        ))}
      </main>
    </Documento>
  );
}
