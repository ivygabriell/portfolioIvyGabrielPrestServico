import { hydrateRoot } from 'react-dom/client';
import { LinkDaConversa, lerLink } from './conversa';
import { Inicio } from './paginas/Inicio';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Previa, lerPrevia } from './previa';
import { ligarSom } from './som';
import type { Textos } from './textos/tipos';

/** Liga o React. O endereço errado é qualquer um: quem diz qual é a página é o HTML pronto. */
export function ligar(textos: Textos) {
  const Pagina = document.querySelector('.nao-encontrada') ? NaoEncontrada : Inicio;
  hydrateRoot(
    document,
    <LinkDaConversa value={lerLink(document)}>
      <Previa value={lerPrevia(document)}>
        <Pagina textos={textos} />
      </Previa>
    </LinkDaConversa>,
  );
  ligarSom();
}
