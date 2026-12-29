// Uma página só de teste, com Trabalhos nas quantidades que o site de hoje não tem (R-17): cada
// categoria traz um número de cartões. Dois e três estão na página de verdade.
import { Previa } from '../../../src/previa';
import { BotaoDeTema } from '../../../src/layout/BotaoDeTema';
import { Documento } from '../../../src/paginas/Documento';
import '../../../src/componentes/botao.css';
import '../../../src/layout/aviso.css';
import { LISTA } from '../../../src/secoes/trabalhos/lista.textos';
import { Trabalhos } from '../../../src/secoes/trabalhos/Trabalhos';
import { en } from '../../../src/textos/en';
import { pt } from '../../../src/textos/pt';

const QUANTIDADES = [1, 3, 4, 5, 6];

const todos = LISTA.flatMap(({ trabalhos }) => trabalhos);
const lista = LISTA.map((categoria, i) => ({
  ...categoria,
  trabalhos: todos
    .slice(i, i + (QUANTIDADES[i] ?? 0))
    .map((trabalho) => ({ ...trabalho, endereco: `https://${trabalho.tela}.example/` })),
}));

/** As duas línguas, uma embaixo da outra. */
export function Pagina() {
  return (
    <Documento textos={pt}>
      <header>
        <BotaoDeTema nome={pt.temaEscuro} />
      </header>
      <main>
        <h1>Bancada dos trabalhos</h1>
        {[pt, en].map((textos) => (
          <div key={textos.lang} data-lingua={textos.lang} lang={textos.lang}>
            <Previa value={false}>
              <Trabalhos textos={textos} lista={lista} />
            </Previa>
          </div>
        ))}
      </main>
    </Documento>
  );
}
