import type { Idioma } from '../../textos/tipos';
import { Quadro } from '../molduras';
import { TEXTOS } from './melhora.textos';
import { NotebookDoSistema } from './Sistema';
import './melhora.css';

/** O sistema antigo, num monitor de tubo. */
function MonitorAntigo({ idioma }: { idioma: Idioma }) {
  const textos = TEXTOS[idioma];
  const pedidos = [
    { codigo: '104', cliente: textos.marina, total: '340', situacao: textos.aprovado },
    { codigo: '103', cliente: textos.otavio, total: '1280', situacao: textos.emAnalise },
    { codigo: '102', cliente: textos.padaria, total: '615', situacao: textos.aprovado },
    { codigo: '101', cliente: textos.julia, total: '92', situacao: textos.entregue },
  ];
  return (
    <span className="tela-melhora-monitor">
      <span className="tela tela-melhora-antes">
        <b className="tela-melhora-titulo">{textos.pedidos}</b>
        <span className="tela-melhora-botoes">
          <span>{textos.abrir}</span>
          <span>{textos.editar}</span>
          <span>{textos.filtro}</span>
          <span>{textos.sair}</span>
        </span>
        <span className="tela-melhora-tabela">
          <span>{textos.codigo}</span>
          <span>{textos.cliente}</span>
          <span>{textos.total}</span>
          <span>{textos.situacao}</span>
          {pedidos.flatMap(({ codigo, cliente, total, situacao }) =>
            [codigo, cliente, total, situacao].map((celula, coluna) => (
              <span key={`${codigo}-${coluna}`}>{celula}</span>
            )),
          )}
        </span>
      </span>
    </span>
  );
}

/** O antes e o depois: o sistema antigo atrás, e o de hoje na frente. */
export function Melhora({ idioma }: { idioma: Idioma }) {
  return (
    <Quadro className="quadro-notebook">
      <MonitorAntigo idioma={idioma} />
      <NotebookDoSistema idioma={idioma} lugar="notebook-melhora" />
    </Quadro>
  );
}
