import type { Textos } from '../textos/tipos';
// Primeiro: ele traz o estilo base, e o das outras partes vem depois.
import { Documento } from './Documento';
import { BotaoConversa } from '../componentes/BotaoConversa';
import { Aviso } from '../layout/Aviso';
import { Cabecalho } from '../layout/Cabecalho';
import { Rodape } from '../layout/Rodape';
import { Secao } from '../secoes/Secao';
import { Topo } from '../secoes/topo/Topo';

export function Inicio({ textos }: { textos: Textos }) {
  const { secoes, orcamento, comecar } = textos;
  return (
    <Documento textos={textos}>
      <a className="pular" href="#conteudo">
        {textos.pular}
      </a>
      <Cabecalho textos={textos} />
      {/* Sem o tabIndex, o "Ir para o conteúdo" rola a página, mas não leva o foco. */}
      <main id="conteudo" tabIndex={-1}>
        <Topo textos={textos.topo} comecar={comecar} linha={textos.linhaDoTopo} />
        <Secao id="servicos" titulo={secoes.servicos} apoio={textos.servicos.apoio} />
        <Secao id="ia" titulo={textos.ia.rotulo} />
        <Secao id="como" titulo={secoes.como} />
        <Secao id="medida" titulo={secoes.medida} />
        <Secao id="trabalhos" titulo={secoes.trabalhos} />
        <Secao id="quem" titulo={secoes.quem} apoio={textos.quem.apoio} />
        <Secao id="duvidas" titulo={secoes.duvidas} apoio={textos.duvidas.apoio} />
        <Secao id="orcamento" titulo={orcamento.titulo} apoio={orcamento.apoio}>
          <BotaoConversa texto={comecar} />
          <p className="botao-linha">{textos.linhaDaChamada}</p>
        </Secao>
      </main>
      <Rodape textos={textos} />
      <Aviso texto={textos.aviso} />
    </Documento>
  );
}
