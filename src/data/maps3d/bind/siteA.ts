import type { Site3DConfig } from '../types';

export const bindSiteA: Site3DConfig = {
  site: 'A',
  name: 'Site A - Ejemplo',
  geometry: [
    { id: 'site-zone', position: [0, 0.01, -12], size: [12, 0.02, 10], kind: 'site-floor' },
    { id: 'wall-left', position: [-10, 2, -10], size: [1, 4, 24], kind: 'wall' },
    { id: 'wall-right', position: [10, 2, -10], size: [1, 4, 24], kind: 'wall' },
    { id: 'wall-back', position: [0, 2, -22], size: [21, 4, 1], kind: 'wall' },
    { id: 'main-left', position: [-5, 2, 0], size: [9, 4, 1], kind: 'wall' },
    { id: 'main-right', position: [6, 2, 0], size: [7, 4, 1], kind: 'wall' },
    { id: 'box-default', position: [-3, 1.1, -11], size: [2.2, 2.2, 2.2], kind: 'box' },
    { id: 'box-backsite', position: [5, 1.1, -16], size: [2.5, 2.2, 2.0], kind: 'box' },
  ],
  entry: {
    playerSpawn: [1, 0, 5],
    playerInitialYaw: 0,
    bots: [
      { id: 'bot-a-close', position: [-7.5, 0, -5], facingAngle: Math.PI * 0.35, callout: 'Corta Izquierda', behavior: { type: 'static' } },
      { id: 'bot-a-default', position: [-3, 0, -13.2], facingAngle: 0, callout: 'Default (Jiggle)', behavior: { type: 'jiggle', peekOffset: [1.8, 0], peekDuration: 0.35, hideDuration: 1.2, speed: 5.5 } },
      { id: 'bot-a-backsite', position: [4, 0, -19], facingAngle: 0, callout: 'Backsite', behavior: { type: 'strafe', axis: 'x', range: 1.8, speed: 3.2 } },
    ],
    clearingRoute: {
      path: [[1, 3], [1, -2], [0, -7], [-1, -14]],
      steps: [
        { order: 1, position: [1, -2], aimTarget: [-7.5, 1.5, -5], label: '1. Esquina izquierda', linkedBotId: 'bot-a-close' },
        { order: 2, position: [0, -7], aimTarget: [-1.2, 1.5, -13.2], label: '2. Default (Jiggle)', linkedBotId: 'bot-a-default' },
        { order: 3, position: [-1, -14], aimTarget: [4, 1.5, -19], label: '3. Backsite', linkedBotId: 'bot-a-backsite' },
      ],
    },
  },
  retake: {
    playerSpawn: [8, 0, -20],
    playerInitialYaw: Math.PI * 0.75,
    spikePosition: [-1.5, 0, -11],
    bots: [
      { id: 'bot-r-main', position: [1, 0, -3], facingAngle: Math.PI, callout: 'Main Post-Plant', behavior: { type: 'static' } },
      { id: 'bot-r-default', position: [-5, 0, -11], facingAngle: Math.PI * 0.5, callout: 'Abrazando caja', behavior: { type: 'jiggle', peekOffset: [0, -1.6], peekDuration: 0.4, hideDuration: 1.4, speed: 5.0 } },
      { id: 'bot-r-right', position: [7.5, 0, -12], facingAngle: -Math.PI * 0.6, callout: 'Esquina derecha', behavior: { type: 'static' } },
    ],
  },
};
