import { hydrateRoot } from 'react-dom/client';
import { LinkDaConversa, lerLink } from './conversa';
import { pedirMovimento } from './movimento/depois';
import { Inicio } from './paginas/Inicio';
import { NaoEncontrada } from './paginas/NaoEncontrada';
import { Previa, lerPrevia } from './previa';
import { ligarSom } from './som';
import type { Textos } from './textos/tipos';

/** Liga o React. O endereço errado é qualquer um: quem diz qual é a página é o HTML pronto. */
export function ligar(textos: Textos) {
  // Antes do React: quem rola a página enquanto ele a assume também conta.
  void pedirMovimento();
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
