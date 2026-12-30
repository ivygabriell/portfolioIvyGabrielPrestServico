// Uma página só de teste, com Trabalhos em todas as quantidades de cartões (R-17). A lista é daqui: a
// do site muda sem mexer nos testes. Os textos têm o tamanho dos maiores do site.
import type { NomeDaTela } from '../../../src/aparelhos/telas';
import { Previa } from '../../../src/previa';
import { BotaoDeTema } from '../../../src/layout/BotaoDeTema';
import { Documento } from '../../../src/paginas/Documento';
import '../../../src/componentes/botao.css';
import '../../../src/layout/aviso.css';
import type { Categoria } from '../../../src/secoes/trabalhos/lista.textos';
import { ListaDaPagina, montarLista } from '../../../src/secoes/trabalhos/da-pagina';
import { Trabalhos } from '../../../src/secoes/trabalhos/Trabalhos';
import { en } from '../../../src/textos/en';
import { pt } from '../../../src/textos/pt';

const cartoes = (telas: NomeDaTela[]) =>
  telas.map((tela, i) => ({
    tela,
    endereco: `https://${tela}.example/`,
    textos: {
      'pt-BR': {
        nome: `Venda e financeiro juntos ${i + 1}`,
        frase: 'Os carros no pátio, as entregas do dia e as peças em falta.',
      },
      en: {
        nome: `Sales and finance together ${i + 1}`,
        frase: 'How much was sold, on which day and through which channel.',
      },
    },
  }));

/**
 * Com 1, 3, 4, 5 e 6 trabalhos. A cafeteria traz uma foto: em Painéis, ela vem primeiro, para estar
 * na tela assim que a categoria é escolhida.
 */
const TODAS: Categoria[] = [
  { id: 'sistemas', cor: 'mostarda', trabalhos: cartoes(['oficina']) },
  { id: 'aplicativos', cor: 'cobalto', trabalhos: cartoes(['sistema', 'integra', 'app']) },
  { id: 'sites', cor: 'laranja', trabalhos: cartoes(['integra', 'app', 'rotina', 'site']) },
  {
    id: 'paineis',
    cor: 'lilas',
    trabalhos: cartoes(['cafe', 'app', 'rotina', 'site', 'pousada']),
  },
  {
    id: 'atendimento',
    cor: 'verde',
    trabalhos: cartoes(['rotina', 'site', 'pousada', 'cafe', 'painel', 'producao']),
  },
];
/** Na prévia, com dois trabalhos ainda sem endereço. */
const SEM_ENDERECO: Categoria[] = [
  {
    id: 'sistemas',
    cor: 'mostarda',
    trabalhos: cartoes(['oficina', 'sistema']).map((trabalho) => ({ ...trabalho, endereco: '' })),
  },
];

const CASOS = [
  { caso: 'pt', textos: pt, lista: TODAS, previa: false },
  { caso: 'en', textos: en, lista: TODAS, previa: false },
  { caso: 'sem-endereco', textos: en, lista: SEM_ENDERECO, previa: true },
];

export function Pagina() {
  return (
    <Documento textos={pt}>
      <header>
        <BotaoDeTema nome={pt.temaEscuro} />
      </header>
      <main>
        <h1>Bancada dos trabalhos</h1>
        {CASOS.map(({ caso, textos, lista, previa }) => (
          <div key={caso} data-caso={caso} lang={textos.lang}>
            <Previa value={previa}>
              <ListaDaPagina value={montarLista(lista, textos.lang, previa)}>
                <Trabalhos textos={textos} />
              </ListaDaPagina>
            </Previa>
          </div>
        ))}
      </main>
    </Documento>
  );
}
