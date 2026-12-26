import type * as THREE from 'three';
import type { BlockGeometry, RampDirection } from '../data/maps3d/types';

export interface MovementConfig {
  maxSpeed: number;
  walkFactor: number;
  crouchFactor: number;
  accel: number;
  counterAccel: number;
  friction: number;
  stopFriction: number;
  gravity: number;
  jumpSpeed: number;
  playerRadius: number;
  eyeHeight: number;
  crouchEyeHeight: number;
}

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  maxSpeed: 5.4,
  walkFactor: 0.55,
  crouchFactor: 0.45,
  accel: 46,
  counterAccel: 102,
  friction: 36,
  stopFriction: 78,
  gravity: 21.5,
  jumpSpeed: 7.35,
  playerRadius: 0.42,
  eyeHeight: 1.62,
  crouchEyeHeight: 1.15,
};

/** Por encima de esta altura un bloque no estorba: se pasa por debajo (heaven, puentes y dinteles). */
const ALTURA_JUGADOR = 1.8;
/** Escalón máximo que se sube andando sin saltar (por debajo de los cantos de 0,35 m de Abyss). */
const ALTURA_ESCALON = 0.28;

export interface InputState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  walk?: boolean;
  crouch?: boolean;
  jump?: boolean;
}

export interface PlayerPhysicsState {
  feetY: number;
  velY: number;
  grounded: boolean;
  crouchT: number;
  jumpHeld: boolean;
  stepAccum: number;
}

export function createPlayerPhysicsState(initialY = 0): PlayerPhysicsState {
  return {
    feetY: initialY,
    velY: 0,
    grounded: true,
    crouchT: 0,
    jumpHeld: false,
    stepAccum: 0,
  };
}

/** Caja vista desde arriba, con sus cotas verticales para poder subirse encima o andar por rampas. */
export interface Box2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  esBordeAbismo?: boolean;
  rampDir?: RampDirection;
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
      minY: b.position[1] - b.size[1] / 2,
      maxY: b.position[1] + b.size[1] / 2,
      esBordeAbismo: b.id.startsWith('canto-') || b.material === 'curb',
      ...(b.kind === 'ramp' && { rampDir: b.rampDir ?? '+z' }),
      ...(b.rotationY && { giro: { cos: Math.cos(b.rotationY), sin: Math.sin(b.rotationY) } }),
    }));
}

function aLocal(x: number, z: number, c: Box2D): [number, number] {
  if (!c.giro) return [x, z];
  const cx = (c.minX + c.maxX) / 2;
  const cz = (c.minZ + c.maxZ) / 2;
  return [
    cx + (x - cx) * c.giro.cos - (z - cz) * c.giro.sin,
    cz + (x - cx) * c.giro.sin + (z - cz) * c.giro.cos,
  ];
}

/** Altura de la cara superior de un bloque o rampa en `(x, z)` si el jugador la pisa. */
function alturaSuperficie(x: number, z: number, radius: number, c: Box2D): number | null {
  if (c.esBordeAbismo) return null;
  const [px, pz] = aLocal(x, z, c);
  const margen = c.rampDir ? radius * 0.35 : radius * 0.55;
  if (px < c.minX - margen || px > c.maxX + margen || pz < c.minZ - margen || pz > c.maxZ + margen) {
    return null;
  }
  if (!c.rampDir) return c.maxY;
  let t = 0;
  if (c.rampDir === '+x') t = (px - c.minX) / Math.max(0.01, c.maxX - c.minX);
  else if (c.rampDir === '-x') t = (c.maxX - px) / Math.max(0.01, c.maxX - c.minX);
  else if (c.rampDir === '+z') t = (pz - c.minZ) / Math.max(0.01, c.maxZ - c.minZ);
  else t = (c.maxZ - pz) / Math.max(0.01, c.maxZ - c.minZ);
  const clamped = Math.max(0, Math.min(1, t));
  return c.minY + clamped * (c.maxY - c.minY);
}

/** ¿Bloquea lateralmente este collider a un jugador cuyos pies están en `feetY`? */
function bloqueaAAltura(x: number, z: number, feetY: number, crouchT: number, c: Box2D): boolean {
  const altoCuerpo = ALTURA_JUGADOR - crouchT * 0.45;
  if (c.minY >= feetY + altoCuerpo) return false;
  if (c.esBordeAbismo) return true;
  if (c.rampDir) {
    const h = alturaSuperficie(x, z, 0.25, c);
    if (h !== null && feetY >= h - 0.38) return false;
    return feetY < c.maxY - ALTURA_ESCALON;
  }
  return feetY < c.maxY - ALTURA_ESCALON;
}

function contactoCirculoCaja(x: number, z: number, radius: number, c: Box2D): { nx: number; nz: number; pen: number } | null {
  const [px, pz] = aLocal(x, z, c);
  const closestX = Math.max(c.minX, Math.min(px, c.maxX));
  const closestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
  const dx = px - closestX;
  const dz = pz - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return null;

  let lnx = 0;
  let lnz = 0;
  let pen = 0;
  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    lnx = dx / dist;
    lnz = dz / dist;
    pen = radius - dist;
  } else {
    const left = px - c.minX;
    const right = c.maxX - px;
    const back = pz - c.minZ;
    const front = c.maxZ - pz;
    const m = Math.min(left, right, back, front);
    if (m === left) { lnx = -1; pen = radius + left; }
    else if (m === right) { lnx = 1; pen = radius + right; }
    else if (m === back) { lnz = -1; pen = radius + back; }
    else { lnz = 1; pen = radius + front; }
  }

  if (!c.giro) return { nx: lnx, nz: lnz, pen };
  return {
    nx: lnx * c.giro.cos + lnz * c.giro.sin,
    nz: -lnx * c.giro.sin + lnz * c.giro.cos,
    pen,
  };
}

export function collidesXZ(x: number, z: number, radius: number, colliders: Box2D[], feetY = 0, crouchT = 0): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.rampDir && feetY === 0) {
      // A nivel del suelo una rampa es caminable desde su base, no una pared cerrada.
      const h = alturaSuperficie(x, z, radius, c);
      if (h !== null && h <= ALTURA_ESCALON + 0.12) continue;
    }
    if (!bloqueaAAltura(x, z, feetY, crouchT, c)) continue;
    if (contactoCirculoCaja(x, z, radius, c)) return true;
  }
  return false;
}

function sueloDebajo(x: number, z: number, radius: number, feetY: number, colliders: Box2D[]): number {
  let suelo = 0;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const h = alturaSuperficie(x, z, radius, c);
    if (h === null) continue;
    if (h <= feetY + 0.36 && h > suelo) suelo = h;
  }
  return suelo;
}

export interface MovementResult {
  speed: number;
  speedRatio: number;
  /** Ratio efectivo para precisión de disparo (1 en el aire, menor agachado). */
  accuracyRatio: number;
  grounded: boolean;
  crouchT: number;
  jumped: boolean;
  landed: boolean;
  footstep: boolean;
}

export function updatePlayerMovement(
  camera: Pick<THREE.PerspectiveCamera, 'position'>,
  velocity: THREE.Vector3,
  yaw: number,
  input: InputState,
  colliders: Box2D[],
  dt: number,
  config: MovementConfig = DEFAULT_MOVEMENT_CONFIG,
  state?: PlayerPhysicsState
): MovementResult {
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

  const grounded = state ? state.grounded : true;
  const crouchWanted = Boolean(input.crouch);
  if (state) {
    const targetCrouch = crouchWanted ? 1 : 0;
    state.crouchT += (targetCrouch - state.crouchT) * Math.min(1, dt * 15);
    if (Math.abs(targetCrouch - state.crouchT) < 0.005) state.crouchT = targetCrouch;
  }
  const crouchT = state ? state.crouchT : crouchWanted ? 1 : 0;

  let targetSpeed = config.maxSpeed;
  if (crouchT > 0.35) targetSpeed = config.maxSpeed * config.crouchFactor;
  else if (input.walk) targetSpeed = config.maxSpeed * config.walkFactor;

  const opposingKeys = (input.a && input.d) || (input.w && input.s);

  if (wishLen > 0) {
    const currentSpeed = Math.hypot(velocity.x, velocity.z);
    // Counter-strafe real estilo Valorant: invertir dirección clava el freno casi al instante.
    const dot = currentSpeed > 0.05 ? (velocity.x * wishX + velocity.z * wishZ) / currentSpeed : 1;
    const effectiveAccel = !grounded
      ? config.accel * 0.22
      : dot < -0.15
        ? config.counterAccel
        : config.accel;

    if (grounded && dot >= -0.15 && dot < 0.85 && currentSpeed > 0.1) {
      // Amortigua el derrape lateral al cambiar de eje para que el movimiento sea seco y preciso.
      const lateralDrop = Math.min(currentSpeed, config.friction * 0.55 * dt);
      const s = (currentSpeed - lateralDrop) / currentSpeed;
      velocity.x *= s;
      velocity.z *= s;
    }

    velocity.x += wishX * effectiveAccel * dt;
    velocity.z += wishZ * effectiveAccel * dt;

    const newSpeed = Math.hypot(velocity.x, velocity.z);
    if (newSpeed > targetSpeed) {
      if (grounded && currentSpeed > targetSpeed + 0.05) {
        const slowed = Math.max(targetSpeed, newSpeed - config.friction * 1.5 * dt);
        const scale = slowed / newSpeed;
        velocity.x *= scale;
        velocity.z *= scale;
      } else {
        const scale = targetSpeed / newSpeed;
        velocity.x *= scale;
        velocity.z *= scale;
      }
    }
  } else {
    const currentSpeed = Math.hypot(velocity.x, velocity.z);
    if (currentSpeed > 0.001) {
      const f = !grounded ? config.friction * 0.12 : opposingKeys ? config.stopFriction : config.friction;
      const drop = f * dt;
      const newSpeed = Math.max(0, currentSpeed - drop);
      const scale = newSpeed / currentSpeed;
      velocity.x *= scale;
      velocity.z *= scale;
    } else {
      velocity.x = 0;
      velocity.z = 0;
    }
  }

  let jumped = false;
  let landed = false;
  let feetY = state ? state.feetY : 0;

  if (state) {
    if (input.jump && !state.jumpHeld && state.grounded) {
      state.velY = config.jumpSpeed;
      state.grounded = false;
      state.jumpHeld = true;
      jumped = true;
    } else if (!input.jump) {
      state.jumpHeld = false;
    }

    if (!state.grounded) {
      state.velY -= config.gravity * dt;
      state.feetY += state.velY * dt;
    }
    feetY = state.feetY;
  }

  // Movimiento XZ con deslizamiento suave por muros rectos y oblicuos.
  const startX = camera.position.x;
  const startZ = camera.position.z;
  const nextX = startX + velocity.x * dt;
  const nextZ = startZ + velocity.z * dt;

  if (!collidesXZ(nextX, nextZ, config.playerRadius, colliders, feetY, crouchT)) {
    camera.position.x = nextX;
    camera.position.z = nextZ;
  } else {
    let movedAxis = false;
    if (Math.abs(velocity.x) > 1e-6 && !collidesXZ(nextX, startZ, config.playerRadius, colliders, feetY, crouchT)) {
      camera.position.x = nextX;
      movedAxis = true;
    } else {
      velocity.x = 0;
    }

    if (Math.abs(velocity.z) > 1e-6 && !collidesXZ(camera.position.x, nextZ, config.playerRadius, colliders, feetY, crouchT)) {
      camera.position.z = nextZ;
      movedAxis = true;
    } else {
      velocity.z = 0;
    }

    // Si ambos ejes quedaron bloqueados contra un muro girado, desliza a lo largo de la tangente si el jugador acompaña el ángulo.
    if (!movedAxis && wishLen > 0) {
      let hit: { nx: number; nz: number; pen: number } | null = null;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (!bloqueaAAltura(nextX, nextZ, feetY, crouchT, c)) continue;
        const ct = contactoCirculoCaja(nextX, nextZ, config.playerRadius, c);
        if (ct && (!hit || ct.pen > hit.pen)) hit = ct;
      }
      if (hit) {
        const tx = -hit.nz;
        const tz = hit.nx;
        const align = wishX * tx + wishZ * tz;
        if (Math.abs(align) > 0.72) {
          const slideSpeed = targetSpeed * align;
          const sx = startX + tx * slideSpeed * dt + hit.nx * 0.002;
          const sz = startZ + tz * slideSpeed * dt + hit.nz * 0.002;
          if (!collidesXZ(sx, sz, config.playerRadius, colliders, feetY, crouchT)) {
            camera.position.x = sx;
            camera.position.z = sz;
            velocity.x = tx * slideSpeed;
            velocity.z = tz * slideSpeed;
          }
        }
      }
    }
  }

  let footstep = false;
  if (state) {
    const floorY = sueloDebajo(camera.position.x, camera.position.z, config.playerRadius, state.feetY, colliders);
    if (state.grounded) {
      // Sigue rampas hacia arriba/abajo o cae si sale del borde de una caja.
      if (floorY < state.feetY - 0.34) {
        state.grounded = false;
        state.velY = 0;
      } else {
        state.feetY = floorY;
        state.velY = 0;
      }
    } else if (state.velY <= 0 && state.feetY <= floorY + 0.02) {
      if (state.velY < -2.2) landed = true;
      state.feetY = floorY;
      state.velY = 0;
      state.grounded = true;
    }

    const eyeOffset = config.eyeHeight + (config.crouchEyeHeight - config.eyeHeight) * state.crouchT;
    camera.position.y = state.feetY + eyeOffset;

    const movedDist = Math.hypot(camera.position.x - startX, camera.position.z - startZ);
    if (state.grounded && !input.walk && state.crouchT < 0.35 && movedDist > 1e-4) {
      state.stepAccum += movedDist;
      if (state.stepAccum >= 1.95) {
        state.stepAccum = 0;
        footstep = true;
      }
    } else if (movedDist < 1e-4) {
      state.stepAccum = Math.min(state.stepAccum, 1.1);
    }
  } else {
    camera.position.y = config.eyeHeight;
  }

  const finalSpeed = Math.hypot(velocity.x, velocity.z);
  const speedRatio = Math.min(1, finalSpeed / config.maxSpeed);
  const nowGrounded = state ? state.grounded : true;
  const accuracyRatio = !nowGrounded ? 1 : speedRatio;

  return {
    speed: finalSpeed,
    speedRatio,
    accuracyRatio,
    grounded: nowGrounded,
    crouchT,
    jumped,
    landed,
    footstep,
  };
}
