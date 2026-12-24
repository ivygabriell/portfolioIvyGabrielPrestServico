import { hydrateRoot } from 'react-dom/client';
import { Inicio } from './paginas/Inicio';
import { pt } from './textos/pt';

hydrateRoot(document, <Inicio textos={pt} />);
