import { memo, Suspense, use, type ReactNode } from 'react';
import './aparelho.css';

// Uma espera que não acaba. O React deixa no lugar o HTML de um <Suspense> que ainda espera, sem
// hidratar o conteúdo.
const NUNCA = new Promise<never>(() => {});
const SoNoHtml = () => use(NUNCA);

interface Props {
  /**
   * O desenho, só no build: {import.meta.env.SSR && <Tela />}. Sem a condição, ele vai também para
   * o JavaScript, e a tela some quando a seção muda de estado, porque o memo não a segura.
   */
  children: ReactNode;
}

/**
 * Um desenho que sai pronto no HTML e que o React não assume no navegador. O porquê está em
 * processo/decisoes/001-telas-vivas.md, e as regras de uso, em LEIA.md.
 *
 * Com o memo, a seção pode mudar de estado sem o React refazer a ilha, que ele trocaria por nada.
 */
export const Ilha = memo(function Ilha({ children }: Props) {
  return (
    <span className="aparelho" aria-hidden="true">
      <Suspense>{import.meta.env.SSR ? children : <SoNoHtml />}</Suspense>
    </span>
  );
});
