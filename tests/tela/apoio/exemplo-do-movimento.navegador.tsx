// O exemplo do contrato do movimento, posto no fim de uma página do site pelo movimento.spec.ts.
import { createRoot } from 'react-dom/client';
import { Exemplo } from '../../../src/movimento/exemplo';

const lugar = document.createElement('div');
lugar.id = 'exemplo';
document.querySelector('main')?.append(lugar);
createRoot(lugar).render(<Exemplo />);
