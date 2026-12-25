import type * as THREE from 'three';
import type { BlockGeometry } from '../data/maps3d/types';

export interface MovementConfig {
  maxSpeed: number;
  accel: number;
  friction: number;
  playerRadius: number;
  eyeHeight: number;
}

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  maxSpeed: 5.4,
  accel: 42,
  friction: 30,
  playerRadius: 0.42,
  eyeHeight: 1.62,
};

/** Por encima de esta altura un bloque no estorba: se pasa por debajo (heaven, puentes y dinteles). */
const ALTURA_JUGADOR = 1.8;

export interface InputState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
}

/** Caja vista desde arriba. Sin `giro` va alineada con los ejes; con él, gira alrededor de su centro. */
export interface Box2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  giro?: { cos: number; sin: number };
}

export function buildCollidersFromGeometry(geometry: BlockGeometry[]): Box2D[] {
  return geometry
    .filter((b) => b.kind !== 'site-floor' && b.kind !== 'accent')
    .filter((b) => b.position[1] - b.size[1] / 2 < ALTURA_JUGADOR)
    .map((b) => ({
      minX: b.position[0] - b.size[0] / 2,
      maxX: b.position[0] + b.size[0] / 2,
      minZ: b.position[2] - b.size[2] / 2,
      maxZ: b.position[2] + b.size[2] / 2,
      ...(b.rotationY && { giro: { cos: Math.cos(b.rotationY), sin: Math.sin(b.rotationY) } }),
    }));
}

export function collidesXZ(x: number, z: number, radius: number, colliders: Box2D[]): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    let px = x;
    let pz = z;
    if (c.giro) {
      // Se lleva el punto a los ejes de la caja: el mismo giro con el que Three.js la dibuja, al revés.
      const cx = (c.minX + c.maxX) / 2;
      const cz = (c.minZ + c.maxZ) / 2;
      px = cx + (x - cx) * c.giro.cos - (z - cz) * c.giro.sin;
      pz = cz + (x - cx) * c.giro.sin + (z - cz) * c.giro.cos;
    }
    const closestX = Math.max(c.minX, Math.min(px, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
    const dx = px - closestX;
    const dz = pz - closestZ;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}

export function updatePlayerMovement(
  camera: Pick<THREE.PerspectiveCamera, 'position'>,
  velocity: THREE.Vector3,
  yaw: number,
  input: InputState,
  colliders: Box2D[],
  dt: number,
  config: MovementConfig = DEFAULT_MOVEMENT_CONFIG
): { speed: number; speedRatio: number } {
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  let wishX = 0;
  let wishZ = 0;

  if (input.w) { wishX += forwardX; wishZ += forwardZ; }
  if (input.s) { wishX -= forwardX; wishZ -= forwardZ; }
  if (input.d) { wishX += rightX;   wishZ += rightZ; }
  if (input.a) { wishX -= rightX;   wishZ -= rightZ; }

  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 0) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  if (wishLen > 0) {
    velocity.x += wishX * config.accel * dt;
    velocity.z += wishZ * config.accel * dt;
    const currentSpeed = Math.hypot(velocity.x, velocity.z);
    if (currentSpeed > config.maxSpeed) {
      const scale = config.maxSpeed / currentSpeed;
      velocity.x *= scale;
      velocity.z *= scale;
    }
  } else {
    const currentSpeed = Math.hypot(velocity.x, velocity.z);
    if (currentSpeed > 0.001) {
      const drop = config.friction * dt;
      const newSpeed = Math.max(0, currentSpeed - drop);
      const scale = newSpeed / currentSpeed;
      velocity.x *= scale;
      velocity.z *= scale;
    } else {
      velocity.x = 0;
      velocity.z = 0;
    }
  }

  const nextX = camera.position.x + velocity.x * dt;
  if (!collidesXZ(nextX, camera.position.z, config.playerRadius, colliders)) {
    camera.position.x = nextX;
  } else {
    velocity.x = 0;
  }

  const nextZ = camera.position.z + velocity.z * dt;
  if (!collidesXZ(camera.position.x, nextZ, config.playerRadius, colliders)) {
    camera.position.z = nextZ;
  } else {
    velocity.z = 0;
  }

  camera.position.y = config.eyeHeight;

  const finalSpeed = Math.hypot(velocity.x, velocity.z);
  return {
    speed: finalSpeed,
    speedRatio: Math.min(1, finalSpeed / config.maxSpeed),
  };
}
