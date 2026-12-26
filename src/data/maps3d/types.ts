export type Vec2 = [x: number, z: number];
export type Vec3 = [x: number, y: number, z: number];
export type SiteKey = 'A' | 'B' | 'C';
export type TrainingMode = 'entry' | 'retake';
export type RampDirection = '+x' | '-x' | '+z' | '-z';
export type BlockMaterial = 'wall' | 'radianite' | 'crate' | 'metal' | 'stone' | 'wood' | 'curb';

export interface BlockGeometry {
  id: string;
  position: Vec3;
  size: Vec3;
  rotationY?: number;
  kind?: 'wall' | 'box' | 'site-floor' | 'accent' | 'ramp';
  /** Dirección en ejes locales hacia donde sube la rampa (de base Y-size/2 a cima Y+size/2). */
  rampDir?: RampDirection;
  material?: BlockMaterial;
  color?: string;
}

export type BotBehavior =
  | { type: 'static' }
  | {
      type: 'jiggle';
      peekOffset: Vec2;
      peekDuration: number;
      hideDuration: number;
      speed: number;
    }
  | {
      type: 'strafe';
      axis: 'x' | 'z';
      range: number;
      speed: number;
    };

export interface BotSpawn {
  id: string;
  position: Vec3;
  facingAngle?: number;
  callout?: string;
  behavior?: BotBehavior;
}

export interface ClearingStep {
  order: number;
  position: Vec2;
  aimTarget: Vec3;
  label: string;
  linkedBotId?: string;
}

export interface ClearingRoute {
  path: Vec2[];
  steps: ClearingStep[];
}

export interface SiteScenario {
  playerSpawn: Vec3;
  playerInitialYaw: number;
  bots: BotSpawn[];
  clearingRoute?: ClearingRoute;
  spikePosition?: Vec3;
}

export interface Site3DConfig {
  site: SiteKey;
  name: string;
  geometry: BlockGeometry[];
  entry: SiteScenario;
  retake: SiteScenario;
}

export interface Map3DConfig {
  id: string;
  name: string;
  sites: Partial<Record<SiteKey, Site3DConfig>>;
}
