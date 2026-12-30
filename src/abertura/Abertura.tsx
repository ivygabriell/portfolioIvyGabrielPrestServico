import './abertura.css';

/**
 * O nome que cobre a página ao abrir (R-19). Quem o mostra é o script de src/abertura/navegador.ts. O
 * leitor de tela não o anuncia: o nome já está no cabeçalho.
 */
export function Abertura({ nome }: { nome: string }) {
  return (
    <div className="abertura" aria-hidden="true" hidden>
      <p>
        {nome.split(' ').map((palavra) => (
          <span key={palavra}>
            {[...palavra].map((letra, i) => (
              <i key={i}>{letra}</i>
            ))}
          </span>
        ))}
      </p>
    </div>
  );
}
