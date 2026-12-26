import './secao.css';

interface Props {
  id: string;
  titulo: string;
  apoio?: string;
}

/** A moldura de uma seção, só com a cabeça. */
export function Secao({ id, titulo, apoio }: Props) {
  return (
    <section id={id} className="secao">
      <div className="secao-cabeca">
        <h2>{titulo}</h2>
        {apoio !== undefined && <p>{apoio}</p>}
      </div>
    </section>
  );
}
