import type { Textos } from '../textos/tipos';
// Primeiro: ele traz o estilo base, e o das outras partes vem depois.
import { Documento } from './Documento';
// Antes do layout e das seções: o estilo de cada parte ajusta o do botão.
import '../componentes/botao.css';
import { Abertura } from '../abertura/Abertura';
import { Aviso } from '../layout/Aviso';
import { Cabecalho } from '../layout/Cabecalho';
import { Rodape } from '../layout/Rodape';
// Antes das seções: o estilo de cada uma vem depois do que elas dividem.
import '../secoes/secao.css';
import { Topo } from '../secoes/topo/Topo';
import { Servicos } from '../secoes/servicos/Servicos';
import { Ia } from '../secoes/ia/Ia';
import { ComoFunciona } from '../secoes/como-funciona/ComoFunciona';
import { SobMedida } from '../secoes/sob-medida/SobMedida';
import { Trabalhos } from '../secoes/trabalhos/Trabalhos';
import { SobreMim } from '../secoes/sobre-mim/SobreMim';
import { Duvidas } from '../secoes/duvidas/Duvidas';
import { ChamadaFinal } from '../secoes/chamada-final/ChamadaFinal';

export function Inicio({ textos }: { textos: Textos }) {
  return (
    <Documento textos={textos}>
      <Abertura nome={textos.abertura} />
      <a className="pular" href="#conteudo">
        {textos.pular}
      </a>
      <Cabecalho textos={textos} />
      {/* Sem o tabIndex, o "Ir para o conteúdo" rola a página, mas não leva o foco. */}
      <main id="conteudo" tabIndex={-1}>
        <Topo textos={textos} />
        <Servicos textos={textos} />
        <Ia textos={textos} />
        <ComoFunciona textos={textos} />
        <SobMedida textos={textos} />
        <Trabalhos textos={textos} />
        <SobreMim textos={textos} />
        <Duvidas textos={textos} />
        <ChamadaFinal textos={textos} />
      </main>
      <Rodape textos={textos} />
      <Aviso texto={textos.aviso} />
    </Documento>
  );
}
