// O exemplo do contrato de src/aparelhos/LEIA.md: um notebook com foto e um celular, no mesmo quadro.
import { Celular, Notebook, Quadro } from '../../../src/aparelhos/molduras';
import { BarraDoCelular, Foto, Selo } from '../../../src/aparelhos/pecas';
import './exemplo-de-tela.css';

export function ExemploDeTela() {
  return (
    <Quadro className="quadro-exemplo">
      <Notebook lugar="exemplo-notebook" className="tela-exemplo">
        <span className="tela-exemplo-menu">Menu lateral</span>
        <span className="tela-exemplo-produto">
          <Foto nome="foto-luminaria.webp" className="tela-exemplo-foto" />
          Luminária
        </span>
      </Notebook>
      <Celular lugar="exemplo-celular">
        <BarraDoCelular />
        <span className="tela-exemplo-recado">
          <Selo icone="casa" cor="mostarda" />
          Pedido a caminho
        </span>
      </Celular>
    </Quadro>
  );
}
