import { comecarConversa } from '../conversa';
import './botao.css';

export function BotaoConversa({ texto }: { texto: string }) {
  return (
    <button type="button" className="botao" onClick={comecarConversa}>
      {texto}
    </button>
  );
}
