import { pedirOrcamento } from '../orcamento';
import './botao-orcamento.css';

export function BotaoOrcamento({ texto }: { texto: string }) {
  return (
    <button type="button" className="botao" onClick={pedirOrcamento}>
      {texto}
    </button>
  );
}
