import { hydrateRoot } from 'react-dom/client';
import { Inicio } from './paginas/Inicio';
import { en } from './textos/en';

hydrateRoot(document, <Inicio textos={en} />);
