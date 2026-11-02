import { isAdventureAction, lineClear, type AdventureAction, type RegionDefinition, type Visitor } from '@isekai/shared';
/** Um encontro por visitante. Não há corrida por loot/alvo, PvP ou persistência de conta. */
export class AdventureSession {
  private nextAttack = 0;
  private attempts: number[] = [];
  constructor(readonly visitor: Visitor, readonly region: RegionDefinition) {}
  action(raw: unknown, now: number): string {
    const v = this.visitor, a = this.region.adventure!;
    this.attempts = this.attempts.filter(time => now - time < 1000);
    if (this.attempts.length >= 6) return 'Aguarde antes de tentar outra ação.';
    this.attempts.push(now);
    if (!v.connected || !isAdventureAction(raw) || raw.seq <= v.actionSeq) return 'Ação inválida ou repetida.';
    v.actionSeq = raw.seq;
    const input: AdventureAction = raw;
    if (input.kind === 'interact') {
      if (input.objectId === a.discovery.id && Math.hypot(v.x - a.discovery.x, v.z - a.discovery.z) <= 3 && lineClear(v, a.discovery, this.region)) {
        if (v.quest === 0) { v.quest = 1; return 'Pulso do Eco descoberto! Use F mirando a sentinela. Espaço: dash para sair do círculo.'; }
        return 'O Eco já está com você nesta sessão.';
      }
      if (input.objectId === a.hub.id && Math.hypot(v.x - a.hub.x, v.z - a.hub.z) <= 3 && v.quest === 3) { v.quest = 4; return 'Expedição concluída! Você descobriu o Eco, superou a sentinela e voltou ao átrio.'; }
      return 'Aproxime-se do ponto indicado para interagir.';
    }
    if (v.quest === 0) return 'Encontre o relicário para descobrir o poder.';
    if (v.powerReadyAt > now) return 'O Pulso do Eco está recarregando.';
    const length = Math.hypot(input.x, input.z);
    if (length < .5 || length > 1.01) return 'Direção do poder inválida.';
    v.powerReadyAt = now + a.tuning.powerCooldownMs; v.pulseAt = now;
    const dx = a.sentinel.x - v.x, dz = a.sentinel.z - v.z, distance = Math.hypot(dx, dz);
    if (v.quest >= 3 || distance > a.tuning.powerRange || (dx * input.x + dz * input.z) / Math.max(.01, distance * length) < .72 || !lineClear(v, a.sentinel, this.region)) return 'O pulso se dissipou. Aproxime-se e mire o centro da sentinela.';
    v.enemyHP = Math.max(0, v.enemyHP - a.tuning.powerDamage); v.quest = 2;
    if (v.enemyHP === 0) { v.quest = 3; v.telegraphAt = 0; return 'Sentinela superada! Volte ao farol do átrio e pressione E.'; }
    return 'Eco atingiu a sentinela. Saia do círculo antes do impacto!';
  }
  tick(now: number): string | undefined {
    const v = this.visitor, a = this.region.adventure!;
    if (!v.connected || v.quest === 0 || v.quest >= 3) { v.telegraphAt = 0; return; }
    if (v.telegraphAt && now >= v.telegraphAt) {
      v.telegraphAt = 0; this.nextAttack = now + a.tuning.attackIntervalMs;
      if (Math.hypot(v.x - v.dangerX, v.z - v.dangerZ) <= a.tuning.attackRadius + .38) {
        v.hp = Math.max(0, v.hp - a.tuning.attackDamage); v.hurtAt = now;
        if (v.hp === 0) {
          v.x = a.hub.x; v.z = a.hub.z - 3; v.hp = a.tuning.maxHP; v.enemyHP = a.tuning.enemyHP; v.quest = 1; v.returns++;
          return 'O átrio acolheu você. Sem perda permanente; o Eco continua desbloqueado. Tente novamente.';
        }
        return 'Impacto! Use Espaço para escapar da próxima marca.';
      }
      return 'Você escapou do impacto.';
    }
    if (!v.telegraphAt && now >= this.nextAttack && Math.hypot(v.x - a.sentinel.x, v.z - a.sentinel.z) <= a.tuning.powerRange + 2) {
      v.dangerX = v.x; v.dangerZ = v.z; v.telegraphAt = now + a.tuning.windupMs;
    }
  }
  suspend() { this.visitor.telegraphAt = 0; this.nextAttack = 0; }
}
