import { createGameServer } from './server.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const server = createGameServer(config);
// Canal privado do processo filho usado pelo laboratório local; nenhum endpoint público.
if (process.send) process.on('message', (message: unknown) => {
  if (message && typeof message === 'object' && 'type' in message && message.type === 'm06-memory') {
    process.send?.({ pid: process.pid, uptimeSeconds: process.uptime(), memory: process.memoryUsage(), cpuMicroseconds: process.cpuUsage() });
  }
  if (message && typeof message === 'object' && 'type' in message && message.type === 'm06-stop') void stop();
});
let stopping = false;
async function stop(): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.info('Encerrando servidor e sessões...');
  await server.gracefullyShutdown(false);
  if (process.connected) process.disconnect();
}
process.once('SIGINT', () => { void stop(); });
process.once('SIGTERM', () => { void stop(); });
if (process.send) process.once('disconnect', () => { void stop(); });

try {
  const bindError = new Promise<never>((_, reject) => server.transport.server!.once('error', reject));
  await Promise.race([server.listen(config.port, config.host), bindError]);
  console.info(`ISEKAI · servidor em http://${config.host}:${config.port} · acesso ${config.restricted ? 'restrito' : 'local'}`);
  process.send?.({ type: 'm06-ready', pid: process.pid });
} catch (error) {
  console.error('Não foi possível iniciar o servidor:', error instanceof Error ? error.message : String(error));
  // Falha de bind não deixa o processo de desenvolvimento pendurado em uma porta ocupada.
  process.exit(1);
}
