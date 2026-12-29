// O exemplo do contrato de src/aparelhos/LEIA.md para trocar de tela: todas montadas desde o
// começo, na mesma célula, e só a escolhida à vista.
import { useState } from 'react';
import { Aparelho } from '../../../src/aparelhos/Aparelho';
import type { Idioma } from '../../../src/textos/tipos';
import './exemplo-de-troca.css';

const OPCOES = [
  { tela: 'ia', nome: 'No notebook' },
  { tela: 'atendimento', nome: 'No celular' },
] as const;

export function ExemploDeTroca({ idioma }: { idioma: Idioma }) {
  const [atual, escolher] = useState<(typeof OPCOES)[number]['tela']>('ia');
  return (
    <>
      {OPCOES.map(({ tela, nome }) => (
        <button key={tela} aria-pressed={tela === atual} onClick={() => escolher(tela)}>
          {nome}
        </button>
      ))}
      <div className="troca">
        {OPCOES.map(({ tela }) => (
          <div key={tela} className={`troca-${tela}`} data-escolhida={tela === atual}>
            <Aparelho tela={tela} idioma={idioma} />
          </div>
        ))}
      </div>
    </>
  );
}
