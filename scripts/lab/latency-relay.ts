import { createServer, connect, type Socket } from 'node:net';

export interface DelayProfile { addedRttMs: number; jitterPerDirectionMs: number; seed: number }
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
}

/** Relay de bytes TCP em loopback. Não descarta/reordena frames da aplicação. */
export async function startLatencyRelay(upstreamPort: number, profile: DelayProfile, port = 0) {
  if (![profile.addedRttMs, profile.jitterPerDirectionMs].every(value => Number.isFinite(value) && value >= 0 && value <= 1000)) throw new Error('Atraso inválido');
  const sockets = new Set<Socket>();
  const cancellers = new Set<() => void>();
  const stats = { connections: 0, bytesUp: 0, bytesDown: 0, chunksUp: 0, chunksDown: 0, maxQueuedBytes: 0 };
  function delayedPipe(source: Socket, destination: Socket, direction: 'Up' | 'Down', seed: number) {
    const random = seededRandom(seed);
    const queue: { data: Buffer; due: number }[] = [];
    let queuedBytes = 0, lastDue = 0, blocked = false, ended = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function flush() {
      timer = undefined;
      if (destination.destroyed || blocked) return;
      while (queue.length && queue[0]!.due <= performance.now()) {
        const item = queue.shift()!;
        queuedBytes -= item.data.length;
        stats[`bytes${direction}`] += item.data.length;
        if (!destination.write(item.data)) { blocked = true; break; }
      }
      if (queuedBytes < 128 * 1024) source.resume();
      if (!blocked && queue.length) timer = setTimeout(flush, Math.max(0, queue[0]!.due - performance.now()));
      else if (!blocked && ended && !queue.length) destination.end();
    }
    const cancel = () => { if (timer) clearTimeout(timer); queue.length = 0; cancellers.delete(cancel); };
    cancellers.add(cancel);
    source.on('data', (data: Buffer) => {
      const delay = Math.max(0, profile.addedRttMs / 2 + (random() * 2 - 1) * profile.jitterPerDirectionMs);
      lastDue = Math.max(lastDue, performance.now() + delay);
      queue.push({ data, due: lastDue }); queuedBytes += data.length;
      stats[`chunks${direction}`]++; stats.maxQueuedBytes = Math.max(stats.maxQueuedBytes, queuedBytes);
      if (queuedBytes > 256 * 1024) source.pause();
      if (!timer && !blocked) flush();
    });
    destination.on('drain', () => { blocked = false; flush(); });
    source.on('end', () => { ended = true; if (!timer && !blocked) flush(); });
    source.on('close', cancel);
  }
  const server = createServer({ allowHalfOpen: true }, downstream => {
    const id = stats.connections++;
    const upstream = connect({ host: '127.0.0.1', port: upstreamPort, allowHalfOpen: true });
    for (const socket of [downstream, upstream]) {
      sockets.add(socket); socket.setNoDelay(true);
      socket.on('close', () => sockets.delete(socket));
      socket.on('error', () => { upstream.destroy(); downstream.destroy(); });
    }
    delayedPipe(downstream, upstream, 'Up', profile.seed + id * 2);
    delayedPipe(upstream, downstream, 'Down', profile.seed + id * 2 + 1);
    downstream.on('close', () => upstream.destroy());
    upstream.on('close', () => downstream.destroy());
  });
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Relay sem porta');
  return {
    port: address.port, profile, stats,
    close: async () => {
      cancellers.forEach(cancel => cancel()); sockets.forEach(socket => socket.destroy());
      await new Promise<void>(resolve => server.close(() => resolve()));
    },
  };
}
