import { hydrateRoot } from 'react-dom/client';
import { pedirMovimento } from '../../../src/movimento/depois';
import { Pagina } from './pagina-dos-trabalhos';

// Como no navegador.tsx do site: antes do React.
void pedirMovimento();
hydrateRoot(document, <Pagina />);
