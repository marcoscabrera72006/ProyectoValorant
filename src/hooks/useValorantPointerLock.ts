import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { capturarRaton } from '../lib/raton';

const DEG_TO_RAD = Math.PI / 180;
const VALORANT_YAW = 0.07;
const MAX_PITCH = THREE.MathUtils.degToRad(85);
/** Al capturar el ratón y pasar a pantalla completa puede llegar un salto que nadie ha hecho con la mano. */
const MS_SIN_MOVER = 120;

interface UseValorantPointerLockOptions {
  cameraRef: React.RefObject<THREE.PerspectiveCamera | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  sensitivity: number;
  calibrationFactor?: number;
  initialYaw?: number;
}

export function useValorantPointerLock({
  cameraRef,
  canvasRef,
  sensitivity,
  calibrationFactor = 1.0,
  initialYaw = 0,
}: UseValorantPointerLockOptions) {
  const [isLocked, setIsLocked] = useState(false);
  const [rawInputActive, setRawInputActive] = useState(false);

  const yawRef = useRef(initialYaw);
  const pitchRef = useRef(0);
  /** Retroceso acumulado sobre la cámara (en radianes) que se recupera suavemente al soltar el gatillo. */
  const recoilPitchRef = useRef(0);
  const recoilYawRef = useRef(0);
  const sensRef = useRef(sensitivity);
  const calRef = useRef(calibrationFactor);
  const lockedAtRef = useRef(0);
  const skipNextRef = useRef(true);

  useEffect(() => { sensRef.current = sensitivity; }, [sensitivity]);
  useEffect(() => { calRef.current = calibrationFactor; }, [calibrationFactor]);

  const syncCameraRotation = useCallback(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    camera.rotation.order = 'YXZ';
    const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitchRef.current + recoilPitchRef.current));
    const yaw = yawRef.current + recoilYawRef.current;
    camera.rotation.set(pitch, yaw, 0);
  }, [cameraRef]);

  /** Pide `unadjustedMovement` y, si el navegador no lo tiene, captura sin él. Si no deja capturar, lanza el error. */
  const lock = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const raw = await capturarRaton(canvas);
    setRawInputActive(raw);
    return raw;
  }, [canvasRef]);

  const unlock = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  const setViewAngles = useCallback((yaw: number, pitch = 0) => {
    yawRef.current = yaw;
    pitchRef.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    recoilPitchRef.current = 0;
    recoilYawRef.current = 0;
    syncCameraRotation();
  }, [syncCameraRotation]);

  /** Aplica el tirón visual de recoil a la cámara (en grados), estilo Valorant. */
  const applyRecoilTarget = useCallback((targetYawDeg: number, targetPitchDeg: number) => {
    recoilYawRef.current = -targetYawDeg * DEG_TO_RAD;
    recoilPitchRef.current = targetPitchDeg * DEG_TO_RAD;
    syncCameraRotation();
  }, [syncCameraRotation]);

  /** Recupera suavemente el retroceso visual cuando se deja de disparar. */
  const decayRecoil = useCallback((dt: number, shooting: boolean) => {
    if (shooting) return;
    if (Math.abs(recoilPitchRef.current) < 1e-4 && Math.abs(recoilYawRef.current) < 1e-4) {
      recoilPitchRef.current = 0;
      recoilYawRef.current = 0;
      return;
    }
    const factor = Math.exp(-dt * 11);
    recoilPitchRef.current *= factor;
    recoilYawRef.current *= factor;
    syncCameraRotation();
  }, [syncCameraRotation]);

  useEffect(() => {
    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      if (locked) ignoreJump();
      setIsLocked(locked);
    };
    const ignoreJump = () => { lockedAtRef.current = performance.now(); skipNextRef.current = true; };

    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (performance.now() - lockedAtRef.current < MS_SIN_MOVER) return;
      if (skipNextRef.current) { skipNextRef.current = false; return; }
      if (!cameraRef.current) return;

      const radPerCount = sensRef.current * VALORANT_YAW * DEG_TO_RAD * calRef.current;
      const dYaw = -e.movementX * radPerCount;
      const dPitch = -e.movementY * radPerCount;

      // Si el jugador tira del ratón hacia abajo durante la ráfaga, consume primero el recoil acumulado (como en Valorant).
      if (dPitch < 0 && recoilPitchRef.current > 0) {
        const absorb = Math.min(recoilPitchRef.current, -dPitch);
        recoilPitchRef.current -= absorb;
        pitchRef.current += dPitch + absorb;
      } else {
        pitchRef.current += dPitch;
      }
      yawRef.current += dYaw;
      pitchRef.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitchRef.current));

      syncCameraRotation();
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('fullscreenchange', ignoreJump);
    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('fullscreenchange', ignoreJump);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, [cameraRef, canvasRef, syncCameraRotation]);

  return {
    isLocked,
    rawInputActive,
    lock,
    unlock,
    setViewAngles,
    applyRecoilTarget,
    decayRecoil,
    yawRef,
    pitchRef,
    recoilYawRef,
    recoilPitchRef,
  };
}
