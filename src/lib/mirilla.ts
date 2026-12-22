export type EstiloMirilla = 'Punto' | 'Cruz' | 'Clásica' | 'Especial'

export interface LineasMirilla {
  activas: boolean
  opacidad: number
  largoH: number
  largoV: number
  grosor: number
  separacion: number
}

export interface ConfigMirilla {
  color: string
  contorno: boolean
  contornoOpacidad: number
  contornoGrosor: number
  punto: boolean
  puntoOpacidad: number
  puntoGrosor: number
  interiores: LineasMirilla
  exteriores: LineasMirilla
}

const COLORES_VALORANT: Record<string, string> = {
  '0': '#ffffff',
  '1': '#00ff00',
  '2': '#7fff00',
  '3': '#dfff00',
  '4': '#ffff00',
  '5': '#00ffff',
  '6': '#ff00ff',
  '7': '#ff0000',
}

const num = (v: string | undefined, defecto: number): number => {
  if (v === undefined) return defecto
  const n = Number(v)
  return Number.isFinite(n) ? n : defecto
}

const acotar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function esCodigoMirillaValido(codigo: string): boolean {
  return /^0;[\w.;-]+$/.test(codigo.trim())
}

/**
 * Decodifica el bloque principal (`P`) de un código de perfil de mirilla de Valorant.
 * Devuelve parámetros listos para dibujar en SVG sin mutar la entrada.
 */
export function parsearCodigoMirilla(codigo: string): ConfigMirilla | null {
  const limpio = codigo.trim()
  if (!esCodigoMirillaValido(limpio)) return null

  const partes = limpio.split(';')
  const inicioP = partes.indexOf('P')
  if (inicioP === -1) return null

  const mapa = new Map<string, string>()
  for (let i = inicioP + 1; i < partes.length; i += 2) {
    const clave = partes[i]
    if (clave === 'A' || clave === 'S') break
    const valor = partes[i + 1]
    if (valor !== undefined) mapa.set(clave, valor)
  }

  const colorId = mapa.get('c') ?? '0'
  const hexPersonal = mapa.get('u')
  let color = COLORES_VALORANT[colorId] ?? '#ffffff'
  if (hexPersonal && /^[0-9a-fA-F]{6,8}$/.test(hexPersonal)) {
    color = `#${hexPersonal.slice(0, 6)}`
  }

  const contorno = mapa.get('h') !== '0'
  const contornoOpacidad = acotar(num(mapa.get('o'), 0.5), 0, 1)
  const contornoGrosor = acotar(num(mapa.get('t'), 1), 1, 6)

  const punto = mapa.get('d') === '1'
  const puntoOpacidad = acotar(num(mapa.get('a'), 1), 0, 1)
  const puntoGrosor = acotar(num(mapa.get('z'), 2), 1, 6)

  const largo0H = acotar(num(mapa.get('0l'), 6), 0, 20)
  const largo0V = mapa.has('0v') ? acotar(num(mapa.get('0v'), largo0H), 0, 20) : largo0H
  const interiores: LineasMirilla = {
    activas: mapa.get('0b') !== '0',
    opacidad: acotar(num(mapa.get('0a'), 0.8), 0, 1),
    largoH: largo0H,
    largoV: largo0V,
    grosor: acotar(num(mapa.get('0t'), 2), 0, 10),
    separacion: acotar(num(mapa.get('0o'), 3), 0, 20),
  }

  const largo1H = acotar(num(mapa.get('1l'), 2), 0, 10)
  const largo1V = mapa.has('1v') ? acotar(num(mapa.get('1v'), largo1H), 0, 10) : largo1H
  const exteriores: LineasMirilla = {
    activas: mapa.get('1b') !== '0',
    opacidad: acotar(num(mapa.get('1a'), 0.35), 0, 1),
    largoH: largo1H,
    largoV: largo1V,
    grosor: acotar(num(mapa.get('1t'), 2), 0, 10),
    separacion: acotar(num(mapa.get('1o'), 10), 0, 40),
  }

  return {
    color,
    contorno,
    contornoOpacidad,
    contornoGrosor,
    punto,
    puntoOpacidad,
    puntoGrosor,
    interiores,
    exteriores,
  }
}

export function clasificarMirilla(config: ConfigMirilla | null): EstiloMirilla {
  if (!config) return 'Clásica'
  const tieneInteriores = config.interiores.activas && config.interiores.opacidad > 0 && config.interiores.grosor > 0 && (config.interiores.largoH > 0 || config.interiores.largoV > 0)
  const tieneExteriores = config.exteriores.activas && config.exteriores.opacidad > 0 && config.exteriores.grosor > 0 && (config.exteriores.largoH > 0 || config.exteriores.largoV > 0)
  if (config.punto && !tieneInteriores && !tieneExteriores) return 'Punto'
  if (tieneInteriores && !tieneExteriores && config.interiores.separacion <= 1) return 'Cruz'
  return 'Clásica'
}
