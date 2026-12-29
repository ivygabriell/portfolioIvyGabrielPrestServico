import type { Idioma } from '../../textos/tipos';
import { Notebook, Quadro } from '../molduras';
import { Cabeca, Icone, Menu, Selo, type NomeDoIcone } from '../pecas';
import { TEXTOS } from './auto.textos';
import './auto.css';

interface PropsDoFluxo {
  nome: string;
  cor: 'cobalto' | 'laranja' | 'mostarda' | 'verde';
  passos: readonly { nome: string; estado: string }[];
  /** O de cada passo, na mesma ordem. O primeiro é também o do fluxo. */
  icones: readonly [NomeDoIcone, NomeDoIcone, NomeDoIcone, NomeDoIcone];
}

/** Uma linha da tela. Parada, mostra todos os passos feitos; o andamento é todo do auto.css. */
function Fluxo({ nome, cor, passos, icones }: PropsDoFluxo) {
  const [primeiroIcone] = icones;
  const estados = passos.map(({ estado }) => estado);
  return (
    <span className={`tela-cartao tela-auto-fluxo tela-auto-${cor}`}>
      <Selo icone={primeiroIcone} cor={cor} />
      <span className="tela-auto-nome">
        <b>{nome}</b>
        <span className="tela-auto-estado">
          <small>{estados.at(-1)}</small>
          {/* Os estados de antes, que só aparecem com o fluxo andando. */}
          {estados.slice(0, -1).map((estado) => (
            <small className="tela-auto-antes" data-estado={estado} key={estado} />
          ))}
        </span>
      </span>
      <span className="tela-auto-passos">
        {passos.map((passo, i) => (
          <span className="tela-auto-passo" key={passo.nome}>
            <span className="tela-auto-bola">
              <Icone nome={icones[i] ?? primeiroIcone} />
              <Icone nome="ok" />
            </span>
            <span className="tela-detalhe tela-auto-legenda">
              {passo.nome}
              <small>{passo.estado}</small>
            </span>
          </span>
        ))}
      </span>
      <span className="tela-auto-chave" />
    </span>
  );
}

/**
 * Quatro automações ligadas. Os fluxos andam com a classe fluxos-andando no elemento em volta, e
 * param onde estão se ele ganha também fluxos-pausados. Sem movimento, ficam completos.
 */
export function Auto({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  return (
    <Quadro className="quadro-notebook">
      <Notebook className="tela-auto">
        <Menu
          marca={{ nome: textos.marca, icone: 'raio', cor: 'laranja' }}
          itens={[
            { nome: textos.fluxos, icone: 'raio', quantos: 4 },
            { nome: textos.historico, icone: 'hora' },
            { nome: textos.avisos, icone: 'sino' },
            { nome: textos.conexoes, icone: 'caixas' },
            { nome: textos.ajustes, icone: 'ajuste' },
          ]}
          atual={textos.fluxos}
          usuario={{ nome: textos.usuario, papel: textos.papel }}
        />
        <span className="tela-principal">
          <Cabeca
            titulo={textos.fluxos}
            apoio={textos.ligados}
            busca={{ texto: textos.buscar, atalho: textos.atalho }}
            acao={textos.novo}
          />
          <span className="tela-auto-fluxos">
            <Fluxo
              nome={textos.pedido}
              cor="laranja"
              passos={textos.passosDoPedido}
              icones={['carta', 'caixa', 'cartao', 'fala']}
            />
            <Fluxo
              nome={textos.cobranca}
              cor="cobalto"
              passos={textos.passosDaCobranca}
              icones={['agenda', 'fala', 'cartao', 'barras']}
            />
            <Fluxo
              nome={textos.contato}
              cor="verde"
              passos={textos.passosDoContato}
              icones={['gente', 'folha', 'hora', 'sino']}
            />
            <Fluxo
              nome={textos.estoque}
              cor="mostarda"
              passos={textos.passosDoEstoque}
              icones={['caixa', 'folha', 'envia', 'agenda']}
            />
          </span>
        </span>
      </Notebook>
    </Quadro>
  );
}
