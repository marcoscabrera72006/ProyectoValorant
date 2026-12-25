import { sound } from './sound';
import type { SpikeVisual } from './spikeVisual';

export const SPIKE_SEGUNDOS = 45;
export const DEFUSE_SEGUNDOS = 7;
export const MITAD_SEGUNDOS = 3.5;
export const DEFUSE_DISTANCIA = 2.5;

const inicial = (active: boolean) => ({
  active,
  timeLeft: SPIKE_SEGUNDOS,
  beepAccumulator: 0,
  defuseProgress: 0,
  halfDefused: false,
  isDefusing: false,
  status: 'planted' as 'planted' | 'defused' | 'exploded',
});

export const spikeState = inicial(false);

/** Vuelve a plantarla para otra ronda. Sin `active`, la Spike se ve pero no cuenta ni se desactiva. */
export function resetSpike(active: boolean, spikeVisual?: SpikeVisual) {
  Object.assign(spikeState, inicial(active));
  spikeVisual?.reset();
}

export function updateSpike(
  dt: number,
  holdingKey4: boolean,
  distanceToSpike: number,
  spikeVisual?: SpikeVisual
) {
  if (!spikeState.active || spikeState.status !== 'planted') return;

  spikeState.timeLeft = Math.max(0, spikeState.timeLeft - dt);

  if (spikeState.timeLeft === 0) {
    spikeState.status = 'exploded';
    spikeState.isDefusing = false;
    sound.playSpikeExplode();
    spikeVisual?.setExploded();
    return;
  }

  let urgency: 0 | 1 | 2 | 3 = 0;
  let beepInterval = 1.0;

  if (spikeState.timeLeft <= 5) {
    urgency = 3;
    beepInterval = 0.125;
  } else if (spikeState.timeLeft <= 10) {
    urgency = 2;
    beepInterval = 0.25;
  } else if (spikeState.timeLeft <= 20) {
    urgency = 1;
    beepInterval = 0.5;
  }

  spikeState.beepAccumulator += dt;
  if (spikeState.beepAccumulator >= beepInterval) {
    spikeState.beepAccumulator -= beepInterval;
    sound.playSpikeBeep(urgency);
    spikeVisual?.triggerPulse();
  }

  const canDefuse = holdingKey4 && distanceToSpike < DEFUSE_DISTANCIA;

  if (canDefuse) {
    if (!spikeState.isDefusing) {
      spikeState.isDefusing = true;
      sound.playDefuseStart();
    }

    spikeState.defuseProgress += dt;

    if (!spikeState.halfDefused && spikeState.defuseProgress >= MITAD_SEGUNDOS) {
      spikeState.halfDefused = true;
      sound.playHalfDefuse();
    }

    if (spikeState.defuseProgress >= DEFUSE_SEGUNDOS) {
      spikeState.status = 'defused';
      spikeState.isDefusing = false;
      sound.playDefuseComplete();
    }
  } else {
    spikeState.isDefusing = false;
    spikeState.defuseProgress = spikeState.halfDefused ? MITAD_SEGUNDOS : 0;
  }

  spikeVisual?.update(dt, spikeState.halfDefused);
}
