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
  const sensRef = useRef(sensitivity);
  const calRef = useRef(calibrationFactor);
  const lockedAtRef = useRef(0);
  const skipNextRef = useRef(true);

  useEffect(() => { sensRef.current = sensitivity; }, [sensitivity]);
  useEffect(() => { calRef.current = calibrationFactor; }, [calibrationFactor]);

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
    const camera = cameraRef.current;
    if (camera) {
      camera.rotation.order = 'YXZ';
      camera.rotation.set(pitchRef.current, yawRef.current, 0);
    }
  }, [cameraRef]);

  useEffect(() => {
    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      if (locked) ignoreJump();
      setIsLocked(locked);
    };
    // Sin lectura directa, el primer aviso trae lo que hay del cursor al centro, aunque llegue mucho después.
    const ignoreJump = () => { lockedAtRef.current = performance.now(); skipNextRef.current = true; };

    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (performance.now() - lockedAtRef.current < MS_SIN_MOVER) return;
      if (skipNextRef.current) { skipNextRef.current = false; return; }
      const camera = cameraRef.current;
      if (!camera) return;

      const radPerCount = sensRef.current * VALORANT_YAW * DEG_TO_RAD * calRef.current;
      yawRef.current -= e.movementX * radPerCount;
      pitchRef.current -= e.movementY * radPerCount;
      pitchRef.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitchRef.current));

      camera.rotation.order = 'YXZ';
      camera.rotation.set(pitchRef.current, yawRef.current, 0);
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('fullscreenchange', ignoreJump);
    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('fullscreenchange', ignoreJump);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, [cameraRef, canvasRef]);

  return { isLocked, rawInputActive, lock, unlock, setViewAngles, yawRef, pitchRef };
}
