export interface MirillaPreset { clave: string; nombre: string; codigo: string; nota: string }

/**
 * Mirillas de la web, para quien no tenga ninguna guardada. Son códigos normales: se pueden pegar en Valorant.
 * Las claves no se cambian: están guardadas en la mirilla activa de cada jugador.
 */
export const MIRILLAS_PRESET: readonly MirillaPreset[] = [
  { clave: 'vandal', nombre: 'Cruz fina Vandal', codigo: '0;P;c;1;o;1;0t;1;0l;4;0o;2;0a;1;0f;0;1b;0', nota: 'Líneas de un píxel y hueco pequeño: la cabeza se ve entera al primer tiro.' },
  { clave: 'phantom', nombre: 'Cruz abierta Phantom', codigo: '0;P;c;5;o;1;0l;5;0o;5;0a;1;0f;0;1b;0', nota: 'Más gruesa y con hueco amplio, para no perder al rival mientras controlas el spray.' },
  { clave: 'punto', nombre: 'Punto preciso', codigo: '0;P;c;1;o;1;d;1;z;3;0b;0;1b;0', nota: 'Solo un punto con contorno. Nada tapa el objetivo.' },
  { clave: 'cuadrada', nombre: 'Cuadrada', codigo: '0;P;c;4;o;1;0t;8;0l;1;0o;4;0a;1;0f;0;1b;0', nota: 'Un cuadrado vacío para encuadrar la cabeza.' },
  { clave: 'circulo', nombre: 'Círculo hueco', codigo: '0;P;o;1;0t;4;0l;1;0o;5;0a;1;0f;0;1t;8;1l;1;1o;4;1a;1;1m;0;1f;0', nota: 'Lo más redondo que deja hacer Valorant, con el centro libre.' },
]
export const PRESET_INICIAL = MIRILLAS_PRESET[0]
