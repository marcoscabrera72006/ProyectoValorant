import * as THREE from 'three';

const COLOR_ARMED = 0xff4655;
const COLOR_HALF_DEFUSED = 0x38bdf8;

export interface SpikeVisual {
  group: THREE.Group;
  triggerPulse: () => void;
  update: (dt: number, halfDefused: boolean) => void;
  setExploded: () => void;
  reset: () => void;
}

export function createSpikeVisual(position: [number, number, number]): SpikeVisual {
  const group = new THREE.Group();
  group.position.set(position[0], position[1], position[2]);

  const baseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.55, 8);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1a2634,
    roughness: 0.6,
    metalness: 0.4,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.275;
  group.add(base);

  const coreGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.42, 8);
  const coreMat = new THREE.MeshBasicMaterial({ color: COLOR_ARMED });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.6;
  group.add(core);

  const ringGeo = new THREE.RingGeometry(0.35, 0.48, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: COLOR_ARMED,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  let pulse = 0;

  return {
    group,
    triggerPulse() {
      pulse = 1;
    },
    update(dt: number, halfDefused: boolean) {
      pulse = Math.max(0, pulse - dt * 3.8);
      const scale = 1 + (1 - pulse) * 2.2;
      ring.scale.set(scale, scale, 1);
      ringMat.opacity = pulse * 0.75;
      const targetColor = halfDefused ? COLOR_HALF_DEFUSED : COLOR_ARMED;
      ringMat.color.setHex(targetColor);
      coreMat.color.setHex(pulse > 0.35 ? 0xffffff : targetColor);
    },
    setExploded() {
      ring.scale.set(14, 14, 1);
      ringMat.color.setHex(COLOR_ARMED);
      ringMat.opacity = 0.9;
      coreMat.color.setHex(0xffffff);
    },
    reset() {
      pulse = 0;
      ring.scale.set(1, 1, 1);
      ringMat.opacity = 0.2;
      ringMat.color.setHex(COLOR_ARMED);
      coreMat.color.setHex(COLOR_ARMED);
    },
  };
}
