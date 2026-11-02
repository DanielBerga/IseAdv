export type Quality = 'auto' | 'high' | 'medium' | 'low' | 'reference';

export function withinSampleWindow(now: number, frameMs: number, started: number, durationMs = 30000): boolean {
  return now - frameMs >= started && now <= started + durationMs;
}

export function summarize(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const mean = samples.reduce((sum, value) => sum + value, 0) / (samples.length || 1);
  const percentile = (p: number) => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] ?? 0;
  return { samples: samples.length, meanMs: mean, p50Ms: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99), fps: mean > 0 ? 1000 / mean : 0, over50Ms: samples.filter(value => value > 50).length };
}

/** Histerese: desce após 2 janelas lentas, sobe após 8 rápidas, respeitando cooldown. */
export class ResolutionController {
  scale = 1;
  private slow = 0;
  private fast = 0;
  private nextChangeAt = 0;
  observe(frameMs: number, now: number): boolean {
    this.slow = frameMs > 22 ? this.slow + 1 : 0;
    this.fast = frameMs < 15 ? this.fast + 1 : 0;
    if (now < this.nextChangeAt) return false;
    let next = this.scale;
    if (this.slow >= 2) next = Math.max(0.5, this.scale - 0.15);
    else if (this.fast >= 8) next = Math.min(1, this.scale + 0.1);
    if (Math.abs(next - this.scale) < 0.001) return false;
    this.scale = Math.round(next * 100) / 100; this.slow = this.fast = 0;
    this.nextChangeAt = now + (frameMs > 22 ? 5000 : 10000);
    return true;
  }
}
