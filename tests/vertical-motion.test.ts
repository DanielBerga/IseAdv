import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVerticalState, stepVerticalMotion } from '../apps/client/src/vertical-motion.ts';

test('movimento vertical: pulo com Espaco, queda de viaduto e voo livre', () => {
  let state = createVerticalState(10);
  assert.equal(state.grounded, true);

  // Pulo com Espaco sobe acima do chao e pousa exatamente em groundY
  state = stepVerticalMotion(state, {
    dtSec: 0.016, groundY: 10, jumpPressed: true, ascendHeld: true, descendHeld: false, speedTier: 1, allowFlight: false,
  });
  assert.equal(state.grounded, false);
  assert(state.vy > 8.0 && state.y > 10);

  let peakY = state.y;
  for (let i = 0; i < 80; i++) {
    state = stepVerticalMotion(state, {
      dtSec: 0.016, groundY: 10, jumpPressed: false, ascendHeld: false, descendHeld: false, speedTier: 1, allowFlight: false,
    });
    peakY = Math.max(peakY, state.y);
  }
  assert(peakY > 11.4 && peakY < 12.2, `altura de pulo esperada ~11.6m (foi ${peakY})`);
  assert.equal(state.grounded, true);
  assert.equal(state.y, 10);

  // Sair da borda de um viaduto inicia queda livre suave em vez de teleporte instantaneo
  let dropState = stepVerticalMotion(createVerticalState(185.5), {
    dtSec: 0.05, groundY: 14, jumpPressed: false, ascendHeld: false, descendHeld: false, speedTier: 6, allowFlight: false,
  });
  assert.equal(dropState.grounded, false);
  assert(dropState.y > 180 && dropState.y < 185.5);

  // Modo Voo Livre: sobe com Espaco, paira parado e nunca atravessa o chao ao descer
  let fly = createVerticalState(100, true);
  fly = stepVerticalMotion(fly, {
    dtSec: 0.1, groundY: 100, jumpPressed: false, ascendHeld: true, descendHeld: false, speedTier: 25, allowFlight: true,
  });
  assert(fly.y > 108, 'voo 25x deve subir rapidamente');
  const hovered = stepVerticalMotion(fly, {
    dtSec: 0.1, groundY: 100, jumpPressed: false, ascendHeld: false, descendHeld: false, speedTier: 25, allowFlight: true,
  });
  assert.equal(hovered.y, fly.y, 'sem teclas deve pairar na mesma altitude');

  for (let i = 0; i < 10; i++) {
    fly = stepVerticalMotion(fly, {
      dtSec: 0.1, groundY: 100, jumpPressed: false, ascendHeld: false, descendHeld: true, speedTier: 25, allowFlight: true,
    });
  }
  assert.equal(fly.y, 100, 'descida em voo respeita o chao');
});
