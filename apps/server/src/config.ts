export interface ServerConfig {
  port: number; host: string; allowedOrigins: string[]; accessKey: string;
  restricted: boolean; reconnectSeconds: number; inputTimeoutMs: number;
}
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  function integer(name: string, fallback: number, min: number, max: number) {
    const value = Number(env[name] ?? fallback);
    if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${name} deve ser inteiro entre ${min} e ${max}.`);
    return value;
  }
  const host = env.HOST ?? '127.0.0.1';
  if (!['127.0.0.1', '::1', 'localhost'].includes(host)) throw new Error('HOST deve ser loopback. Use proxy TLS/rede privada para convidados.');
  const allowedOrigins = (env.ALLOWED_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173').split(',').map(value => value.trim()).filter(Boolean);
  if (!allowedOrigins.length || allowedOrigins.some(value => { try { const url = new URL(value); return !['http:', 'https:'].includes(url.protocol) || url.origin !== value; } catch { return true; } })) throw new Error('ALLOWED_ORIGINS precisa conter origens HTTP(S) exatas, separadas por vírgula, sem caminho ou barra final.');
  if (env.RESTRICTED_MODE && !['true', 'false'].includes(env.RESTRICTED_MODE)) throw new Error('RESTRICTED_MODE deve ser true ou false.');
  const restricted = env.RESTRICTED_MODE === 'true';
  const accessKey = env.ACCESS_KEY ?? '';
  if (restricted && (accessKey.length < 32 || allowedOrigins.some(value => !value.startsWith('https://')))) throw new Error('Modo restrito exige ACCESS_KEY de pelo menos 32 caracteres e origens HTTPS.');
  return { host, allowedOrigins, restricted, accessKey, port: integer('PORT', 2567, 1, 65535), reconnectSeconds: integer('RECONNECT_SECONDS', 8, 1, 30), inputTimeoutMs: integer('INPUT_TIMEOUT_MS', 300, 100, 1000) };
}
