// O exemplo do contrato de src/aparelhos/LEIA.md: um notebook com foto e um celular, no mesmo quadro.
import { Celular, Notebook, Quadro } from '../../../src/aparelhos/molduras';
import { BarraDoCelular, Foto, Selo } from '../../../src/aparelhos/pecas';
import './exemplo-de-tela.css';

export function ExemploDeTela() {
  return (
    <Quadro className="quadro-exemplo">
      <Notebook lugar="notebook-exemplo" className="tela-exemplo">
        <span className="tela-detalhe tela-exemplo-menu">Menu lateral</span>
        <span className="tela-exemplo-produto">
          <Foto nome="foto-luminaria.webp" className="tela-exemplo-foto" />
          Luminária
        </span>
      </Notebook>
      <Celular lugar="celular-exemplo">
        <BarraDoCelular />
        <span className="tela-exemplo-recado">
          <Selo icone="casa" cor="mostarda" />
          Pedido a caminho
        </span>
        {/* Uma lista que continua para baixo da tela, como nos aplicativos. */}
        <span className="tela-cortada tela-exemplo-lista">
          <span>Mesa de centro</span>
          <span>Banco alto</span>
          <span>Estante</span>
        </span>
      </Celular>
    </Quadro>
  );
}
