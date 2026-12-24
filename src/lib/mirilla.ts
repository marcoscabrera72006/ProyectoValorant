export type EstiloMirilla = 'Punto' | 'Cruz' | 'Clásica' | 'Especial'

export interface LineasMirilla {
  activas: boolean
  opacidad: number
  largoH: number
  largoV: number
  grosor: number
  separacion: number
}

/** Lo que se dibuja con el arma en la mano (el bloque `P` del código). Medidas en píxeles de Valorant a 1080p. */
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

// ---------------------------------------------------------------------------
// Lectura del código
// ---------------------------------------------------------------------------

/** Los ocho colores del menú, en su orden. El 8 es «personalizado» y lleva el suyo en `u`. */
const COLORES_VALORANT = ['#ffffff', '#00ff00', '#7fff00', '#dfff00', '#ffff00', '#00ffff', '#ff00ff', '#ff0000'] as const
const PERSONALIZADO = 8

/** Límites del menú de Valorant y valor de serie. El juego no escribe en el código lo que está de serie. */
const AJUSTES = {
  o: { minimo: 0, maximo: 1, serie: 0.5 }, t: { minimo: 1, maximo: 6, serie: 1 },
  a: { minimo: 0, maximo: 1, serie: 1 }, z: { minimo: 1, maximo: 6, serie: 2 },
  '0a': { minimo: 0, maximo: 1, serie: 0.8 }, '0l': { minimo: 0, maximo: 20, serie: 6 }, '0v': { minimo: 0, maximo: 20, serie: 6 },
  '0t': { minimo: 0, maximo: 10, serie: 2 }, '0o': { minimo: 0, maximo: 20, serie: 3 },
  '1a': { minimo: 0, maximo: 1, serie: 0.35 }, '1l': { minimo: 0, maximo: 10, serie: 2 }, '1v': { minimo: 0, maximo: 10, serie: 2 },
  '1t': { minimo: 0, maximo: 10, serie: 2 }, '1o': { minimo: 0, maximo: 40, serie: 10 },
} as const
/** Interruptores: 1 es encendido y 0 apagado. */
const INTERRUPTORES = { h: true, d: false, b: false, '0b': true, '1b': true, '0g': false, '1g': false } as const

export type LecturaMirilla = { ok: true; codigo: string; config: ConfigMirilla } | { ok: false; error: string }
class CodigoMalo extends Error {}

type Bloque = 'general' | 'P' | 'A' | 'S'
const esBloque = (t: string): t is Bloque => t === 'P' || t === 'A' || t === 'S'

/** Separa el código en sus bloques: general, principal (`P`), al apuntar (`A`) y francotirador (`S`). */
function trocear(codigo: string): Record<Bloque, Map<string, string>> {
  const partes = codigo.split(';')
  if (partes[0] !== '0') {
    throw new CodigoMalo(/^\d+$/.test(partes[0]) && partes.length > 1
      ? 'Ese código es de una versión que todavía no sabemos leer. Los de ahora empiezan por 0;'
      : 'Eso no es un código de mirilla de Valorant: empiezan por 0; y van separados por puntos y comas.')
  }
  const bloques: Record<Bloque, Map<string, string>> = { general: new Map(), P: new Map(), A: new Map(), S: new Map() }
  let bloque: Bloque = 'general'
  for (let i = 1; i < partes.length; i++) {
    const clave = partes[i]
    if (esBloque(clave)) { bloque = clave; continue }
    if (!/^[01]?[a-z]$/.test(clave)) throw new CodigoMalo(`El código no está bien: «${clave.slice(0, 12)}» no es un ajuste de mirilla.`)
    const valor = partes[++i]
    if (valor === undefined || valor === '' || esBloque(valor)) throw new CodigoMalo(`El código está incompleto: a «${clave}» le falta su valor. Cópialo otra vez entero.`)
    bloques[bloque].set(clave, valor)
  }
  return bloques
}

function numero(mapa: Map<string, string>, clave: string): number | null {
  const texto = mapa.get(clave)
  if (texto === undefined) return null
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(texto)) throw new CodigoMalo(`El código no está bien: el valor de «${clave}» tendría que ser un número y es «${texto.slice(0, 12)}».`)
  return Number(texto)
}

function color(mapa: Map<string, string>): string {
  const numeroColor = numero(mapa, 'c') ?? 0
  const propio = mapa.get('u')
  if (propio !== undefined && !/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(propio)) throw new CodigoMalo(`El código no está bien: «${propio.slice(0, 12)}» no es un color.`)
  // `u` se queda escrito aunque después se elija otro color del menú, y entonces el juego no lo usa.
  if (numeroColor === PERSONALIZADO || numero(mapa, 'b') === 1) return propio ? `#${propio.slice(0, 6).toLowerCase()}` : COLORES_VALORANT[0]
  return COLORES_VALORANT[numeroColor] ?? COLORES_VALORANT[0]
}

/**
 * Lee un código de perfil de mirilla de Valorant. Riot no publica el formato: sale de comparar códigos
 * reales con los ajustes que dan (ver docs/ENTRENADOR_AIM.md). Los ajustes que faltan valen lo que de serie,
 * los que se pasan se quedan en el tope del menú y los que no se conocen se ignoran. Si el código está roto,
 * devuelve por qué, en español, y nunca lanza.
 */
export function parseValorantCrosshair(code: string): LecturaMirilla {
  const codigo = code.replace(/[\s"'`«»]/g, '').replace(/;+$/, '')
  if (!codigo) return { ok: false, error: 'Pega el código de la mirilla. En Valorant: Ajustes, Mirilla, y exportar código de perfil.' }
  if (codigo.length > 600) return { ok: false, error: 'Es demasiado largo para ser un código de mirilla.' }
  try {
    const { P: principal, A: apuntando, S: francotirador, general } = trocear(codigo)
    // Aquí no se dibujan, pero si vienen rotos Valorant tampoco aceptaría el código.
    for (const otro of [general, apuntando, francotirador])
      for (const clave of otro.keys()) if (clave !== 'u' && clave !== 't') numero(otro, clave)

    const valor = (clave: keyof typeof AJUSTES) => {
      const { minimo, maximo, serie } = AJUSTES[clave]
      return Math.min(maximo, Math.max(minimo, numero(principal, clave) ?? serie))
    }
    const encendido = (clave: keyof typeof INTERRUPTORES) => (numero(principal, clave) ?? Number(INTERRUPTORES[clave])) === 1
    const lineas = (n: 0 | 1): LineasMirilla => ({
      activas: encendido(`${n}b`), opacidad: valor(`${n}a`), grosor: valor(`${n}t`), separacion: valor(`${n}o`),
      // El largo vertical va unido al horizontal salvo que `g` lo suelte.
      largoH: valor(`${n}l`), largoV: valor(encendido(`${n}g`) ? `${n}v` : `${n}l`),
    })
    return {
      ok: true, codigo,
      config: {
        color: color(principal),
        contorno: encendido('h'), contornoOpacidad: valor('o'), contornoGrosor: valor('t'),
        punto: encendido('d'), puntoOpacidad: valor('a'), puntoGrosor: valor('z'),
        interiores: lineas(0), exteriores: lineas(1),
      },
    }
  } catch (e) {
    if (e instanceof CodigoMalo) return { ok: false, error: e.message }
    throw e
  }
}

// ---------------------------------------------------------------------------
// Dibujo. Lo usan la vista previa de Mirillas y el campo de entrenamiento: así son siempre la misma.
// ---------------------------------------------------------------------------

/** Una capa de la mirilla: su silueta como trazado de SVG, con el centro en (0, 0). Vale también para `Path2D`. */
export interface CapaMirilla { trazado: string; color: string; opacidad: number }
export interface DibujoMirilla { capas: CapaMirilla[]; /** Del centro a lo más lejano, en píxeles. */ alcance: number }

interface Rect { x: number; y: number; ancho: number; alto: number }

function rectangulos(l: LineasMirilla, escala: number): Rect[] {
  if (!l.activas || !l.opacidad || !l.grosor) return []
  const px = (n: number) => Math.max(1, Math.round(n * escala))
  const [grosor, hueco] = [px(l.grosor), Math.round(l.separacion * escala)]
  const lado = -Math.floor(grosor / 2)
  const [h, v] = [l.largoH && px(l.largoH), l.largoV && px(l.largoV)]
  return [
    ...(h ? [{ x: -hueco - h, y: lado, ancho: h, alto: grosor }, { x: hueco, y: lado, ancho: h, alto: grosor }] : []),
    ...(v ? [{ x: lado, y: -hueco - v, ancho: grosor, alto: v }, { x: lado, y: hueco, ancho: grosor, alto: v }] : []),
  ]
}

const trazar = (rs: Rect[]) => rs.map((r) => `M${r.x} ${r.y}h${r.ancho}v${r.alto}h${-r.ancho}z`).join('')

/** `escala` es cuántos píxeles de pantalla ocupa uno de Valorant. Todo cae en píxeles enteros, sin bordes borrosos. */
export function dibujoMirilla(c: ConfigMirilla, escala: number): DibujoMirilla {
  const [interiores, exteriores] = [rectangulos(c.interiores, escala), rectangulos(c.exteriores, escala)]
  const lado = Math.max(1, Math.round(c.puntoGrosor * escala))
  const punto = c.punto && c.puntoOpacidad ? [{ x: -Math.floor(lado / 2), y: -Math.floor(lado / 2), ancho: lado, alto: lado }] : []
  const todo = [...interiores, ...exteriores, ...punto]
  const borde = c.contorno && c.contornoOpacidad ? Math.max(1, Math.round(c.contornoGrosor * escala)) : 0
  const contorno = borde ? todo.map((r) => ({ x: r.x - borde, y: r.y - borde, ancho: r.ancho + 2 * borde, alto: r.alto + 2 * borde })) : []
  return {
    capas: [
      { trazado: trazar(contorno), color: '#000000', opacidad: c.contornoOpacidad },
      { trazado: trazar(interiores), color: c.color, opacidad: c.interiores.opacidad },
      { trazado: trazar(exteriores), color: c.color, opacidad: c.exteriores.opacidad },
      { trazado: trazar(punto), color: c.color, opacidad: c.puntoOpacidad },
    ].filter((capa) => capa.trazado),
    alcance: todo.length && borde + Math.max(...todo.flatMap((r) => [-r.x, -r.y, r.x + r.ancho, r.y + r.alto])),
  }
}
