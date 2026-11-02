import { movementStep, type MoveInput, type RegionDefinition } from '@isekai/shared';

/** Previsão exclusiva do visitante local; cada comando representa um passo de 50 ms. */
export class LocalPrediction {
  position: { x: number; z: number } | null = null;
  private canonical: { x: number; z: number } | null = null;
  private pending: MoveInput[] = [];
  private blockedUntil = -1;
  constructor(private region: RegionDefinition) {}
  get pendingCount() { return this.pending.length; }
  reset() { this.position = this.canonical = null; this.pending = []; this.blockedUntil = -1; }
  push(input: MoveInput) {
    if (!this.position) return;
    if (this.blockedUntil >= 0 || this.pending.length >= 64) {
      // Não continuar prevendo uma história que já não cabe na memória limitada.
      this.pending = []; this.blockedUntil = input.seq;
      this.position = this.canonical && { ...this.canonical }; return;
    }
    this.pending.push({ ...input });
    this.position = movementStep(this.position, input, this.region);
  }
  reconcile(canonical: { x: number; z: number }, consumedSeq: number) {
    this.canonical = { x: canonical.x, z: canonical.z };
    if (this.blockedUntil >= 0 && consumedSeq >= this.blockedUntil) this.blockedUntil = -1;
    this.pending = this.pending.filter(input => input.seq > consumedSeq);
    this.position = { ...this.canonical };
    if (this.blockedUntil < 0) for (const input of this.pending) {
      this.position = movementStep(this.position, input, this.region);
    }
  }
}
