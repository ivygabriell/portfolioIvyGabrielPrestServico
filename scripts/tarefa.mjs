// npm run check:tarefa: o que se confere antes de entregar uma tarefa, em até 60 s. As rápidas
// rodam juntas; os testes, que usam a máquina toda, vêm depois, sozinhos. Todas rodam até o fim,
// mesmo quando uma falha. O que só roda no CI está no CONSTRAINTS.md.
import { spawn } from 'node:child_process';

const RAPIDAS = [
  'check:silenciados',
  'check:tipos',
  'check:lint',
  'check:formato',
  'check:privado',
];
// A check:cobertura sem os testes lentos, que só mudam com a própria ferramenta.
const TESTES = 'check:rapida';

/** Roda o comando, mostra a saída dele de uma vez e devolve o nome se ele falhar. */
const rodar = (/** @type {string} */ nome) =>
  new Promise((pronto) => {
    const processo = spawn('npm', ['run', '--silent', nome]);
    /** @type {Buffer[]} */
    const saida = [];
    processo.stdout.on('data', (parte) => saida.push(parte));
    processo.stderr.on('data', (parte) => saida.push(parte));
    processo.on('close', (codigo) => {
      console.log(`${nome}\n${Buffer.concat(saida)}`);
      pronto(codigo === 0 ? [] : [nome]);
    });
  });

const inicio = performance.now();
const falhas = [...(await Promise.all(RAPIDAS.map(rodar))), await rodar(TESTES)].flat();
const tempo = `${Math.round((performance.now() - inicio) / 1000)} s`;
if (falhas.length === 0) console.log(`Fim da tarefa: tudo certo em ${tempo}.`);
else {
  console.error(`Fim da tarefa, em ${tempo}, falhou: ${falhas.join(', ')}`);
  process.exitCode = 1;
}
