import { TRAZOS_ESCUDO } from '../data/escudoSvg'

/**
 * Motor puro de animación orgánica 2D (Linear Blend Skinning) sobre los vértices reales del escudo.
 *
 * Al deformar suavemente los propios vértices `(x, y)` en lugar de recortar polígonos con `<clipPath>`
 * o `<mask>`, la silueta permanece en una única pieza continua (0 cortes, 0 grietas) y tanto el trazo
 * como el relleno dorado avanzan unidos en todo momento.
 */

export interface PoseLince {
  /** Apertura de mandíbula en grados (-8 cerrada/inhalando .. 0 reposo .. +11.5 rugido). */
  mandibulaGrados: number
  /** Elevación de gruñido del labio superior y colmillos en grados (0 reposo .. +4 rugido). */
  hocicoGrados: number
  /** Flexión orgánica de la oreja delantera alta (-9 atrás .. +2 alerta). */
  orejaDelGrados: number
  /** Flexión orgánica de la oreja trasera (-13 atrás .. +2.5 alerta). */
  orejaTrasGrados: number
  /** Apertura del párpado a lo largo de su eje anatómico de 17° (0.05 cerrado .. 1 abierto). */
  ojoApertura: number
  /** Inclinación general de cabeza/cuello (-4 arriba al rugir .. +3.5 agachado al emerger). */
  cabezaGrados: number
  /** Expansión respiratoria del pecho/melena (-0.3 .. +1). */
  respiracion: number
  /** Fase continua de onda para las puntas del pelaje izquierdo (radianes). */
  faseMelena: number
  /** Amplitud del movimiento del pelaje (0 .. 1.2). */
  amplitudMelena: number
  /** Tensión hacia atrás de la melena durante el rugido (0 .. 1.5). */
  empujeRugido: number
  /** Avance depredador de cabeza y hocico hacia delante en px (-4 .. +14). */
  empujeX: number
  /** Intensidad del destello dorado reactivo en rugidos y furia (0 .. 1). */
  intensidadBrillo: number
  /** Progreso del frente de revelado dorado en la entrada (0 .. 1). */
  revelado: number
  /** Opacidad de las líneas guía doradas durante la formación (0 .. 1). */
  opacidadTrazo: number
  /** Desplazamiento dinámico de la banda especular del oro (-0.12 .. +0.12). */
  desplazamientoLuz: number
}

interface VerticePonderado {
  x: number
  y: number
  esOjo: boolean
  wOrejaDel: number
  wOrejaTras: number
  wMandibula: number
  wHocico: number
  wMelena: number
  wCabeza: number
}

function smoothstep(borde0: number, borde1: number, x: number): number {
  if (borde1 === borde0) return 0
  const t = Math.max(0, Math.min(1, (x - borde0) / (borde1 - borde0)))
  return t * t * (3 - 2 * t)
}

/** Suaviza interpolación entre 0 y 1 con derivada nula en ambos extremos (sin esquinas robóticas). */
function curvaSuave(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return c * c * (3 - 2 * c)
}

function interpolarTramo(t: number, t0: number, t1: number, v0: number, v1: number): number {
  if (t <= t0) return v0
  if (t >= t1) return v1
  return v0 + (v1 - v0) * curvaSuave((t - t0) / (t1 - t0))
}

/** Evalúa una curva suave por tramos `[[tiempo, valor], ...]`. */
function evaluarCurva(t: number, claves: readonly (readonly [number, number])[]): number {
  if (t <= claves[0][0]) return claves[0][1]
  for (let i = 0; i < claves.length - 1; i++) {
    const [t0, v0] = claves[i]
    const [t1, v1] = claves[i + 1]
    if (t <= t1) return interpolarTramo(t, t0, t1, v0, v1)
  }
  return claves[claves.length - 1][1]
}

const NUM_REGEX = /-?\d+(?:\.\d+)?/g

/**
 * Parsea las 11 rutas originales, subdivide segmentos largos (> 10 px) para que las curvas
 * se doblen con suavidad orgánica y precalcula los pesos anatómicos una sola vez.
 */
function construirMallaBase(): VerticePonderado[][] {
  return TRAZOS_ESCUDO.map((d, idxRuta) => {
    const nums = (d.match(NUM_REGEX) ?? []).map(Number)
    const crudos: [number, number][] = []
    for (let i = 0; i < nums.length - 1; i += 2) {
      crudos.push([nums[i], nums[i + 1]])
    }

    const subdivididos: [number, number][] = []
    const n = crudos.length
    for (let i = 0; i < n; i++) {
      const [x1, y1] = crudos[i]
      const [x2, y2] = crudos[(i + 1) % n]
      subdivididos.push([x1, y1])
      const dist = Math.hypot(x2 - x1, y2 - y1)
      if (dist > 10) {
        const pasos = Math.ceil(dist / 8)
        for (let s = 1; s < pasos; s++) {
          const u = s / pasos
          subdivididos.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u])
        }
      }
    }

    return subdivididos.map(([x, y]): VerticePonderado => {
      const esOjo = idxRuta === 5

      // Oreja delantera alta (raíz y=158 -> punta y=16), curvatura cuadrática de cartílago
      const enConoOrejaDel = smoothstep(145, 178, x) * (1 - smoothstep(270, 315, x))
      const baseOrejaDel = idxRuta === 4 ? 0 : smoothstep(158, 22, y) * enConoOrejaDel
      const wOrejaDel = baseOrejaDel > 0 ? Math.pow(baseOrejaDel, 1.25) : 0

      // Oreja trasera independiente (ruta 4)
      const baseOrejaTras = idxRuta === 4 ? smoothstep(112, 30, y) : 0
      const wOrejaTras = baseOrejaTras > 0 ? Math.pow(baseOrejaTras, 1.2) : 0

      // Mandíbula inferior + colmillos inferiores (rutas 6 y 7), con transición elástica en garganta
      let wMandibula = 0
      if (idxRuta === 6 || idxRuta === 7) {
        wMandibula = 1
      } else if (idxRuta !== 8 && idxRuta !== 9 && idxRuta !== 10) {
        const wx = smoothstep(295, 338, x) * (1 - smoothstep(396, 416, x))
        const wy = smoothstep(308, 326, y) * (1 - smoothstep(386, 398, y))
        wMandibula = wx * wy
      }

      // Hocico superior + nariz + colmillos superiores (sin tocar ojo ni mandíbula inferior)
      const wHocico =
        esOjo || idxRuta === 6 || idxRuta === 7
          ? 0
          : smoothstep(345, 410, x) * smoothstep(200, 238, y) * (1 - smoothstep(306, 316, y))

      // Puntas de la melena izquierda y arco exterior
      const baseMelena = (1 - smoothstep(140, 275, x)) * smoothstep(130, 260, y)
      const wMelena = idxRuta === 0 ? Math.max(baseMelena, 0.75) : baseMelena

      // Peso vertical de cabeza/cuello desde la base del pecho
      const wCabeza = smoothstep(460, 140, y)

      return { x, y, esOjo, wOrejaDel, wOrejaTras, wMandibula, wHocico, wMelena, wCabeza }
    })
  })
}

const MALLA_BASE: readonly (readonly VerticePonderado[])[] = construirMallaBase()

// Constantes precalculadas para el eje anatómico del párpado (17°)
const OJO_CX = 370
const OJO_CY = 188
const OJO_COS = Math.cos((17 * Math.PI) / 180)
const OJO_SIN = Math.sin((17 * Math.PI) / 180)

/** Genera las 11 cadenas SVG `d` deformadas suavemente para una pose dada (0 cortes garantizados). */
export function deformarRutasLince(pose: PoseLince): string[] {
  const radOrejaDel = (pose.orejaDelGrados * Math.PI) / 180
  const cosOD = Math.cos(radOrejaDel)
  const sinOD = Math.sin(radOrejaDel)

  const radOrejaTras = (pose.orejaTrasGrados * Math.PI) / 180
  const cosOT = Math.cos(radOrejaTras)
  const sinOT = Math.sin(radOrejaTras)

  const radMand = (pose.mandibulaGrados * Math.PI) / 180
  const cosM = Math.cos(radMand)
  const sinM = Math.sin(radMand)

  const radHoc = (-pose.hocicoGrados * Math.PI) / 180
  const cosH = Math.cos(radHoc)
  const sinH = Math.sin(radHoc)

  const radCab = (pose.cabezaGrados * Math.PI) / 180
  const cosC = Math.cos(radCab)
  const sinC = Math.sin(radCab)

  const escala = 1 + pose.respiracion * 0.013
  const despYResp = pose.respiracion * 1.8

  return MALLA_BASE.map((poligono) => {
    const partes = new Array<string>(poligono.length)
    for (let i = 0; i < poligono.length; i++) {
      const v = poligono[i]
      let x = v.x
      let y = v.y

      // 1. Apertura orgánica del párpado en su ángulo real
      if (v.esOjo && pose.ojoApertura !== 1) {
        const dx = x - OJO_CX
        const dy = y - OJO_CY
        const lx = dx * OJO_COS + dy * OJO_SIN
        const ly = (-dx * OJO_SIN + dy * OJO_COS) * pose.ojoApertura
        x = OJO_CX + lx * OJO_COS - ly * OJO_SIN
        y = OJO_CY + lx * OJO_SIN + ly * OJO_COS
      }

      // 2. Flexión cartilaginosa de oreja delantera (pivote 224, 148)
      if (v.wOrejaDel > 0.001 && radOrejaDel !== 0) {
        const dx = x - 224
        const dy = y - 148
        const rx = 224 + dx * cosOD - dy * sinOD
        const ry = 148 + dx * sinOD + dy * cosOD
        x += (rx - x) * v.wOrejaDel
        y += (ry - y) * v.wOrejaDel
      }

      // 3. Flexión de oreja trasera (pivote 316, 106)
      if (v.wOrejaTras > 0.001 && radOrejaTras !== 0) {
        const dx = x - 316
        const dy = y - 106
        const rx = 316 + dx * cosOT - dy * sinOT
        const ry = 106 + dx * sinOT + dy * cosOT
        x += (rx - x) * v.wOrejaTras
        y += (ry - y) * v.wOrejaTras
      }

      // 4. Mandíbula inferior con estiramiento elástico de garganta (pivote 318, 316)
      if (v.wMandibula > 0.001 && pose.mandibulaGrados !== 0) {
        const dx = x - 318
        const dy = y - 316
        const rx = 318 + dx * cosM - dy * sinM
        const ry = 316 + dx * sinM + dy * cosM + pose.mandibulaGrados * 0.2
        x += (rx - x) * v.wMandibula
        y += (ry - y) * v.wMandibula
      }

      // 5. Gesto de gruñido en hocico y colmillos superiores (pivote 348, 248)
      if (v.wHocico > 0.001 && radHoc !== 0) {
        const dx = x - 348
        const dy = y - 248
        const rx = 348 + dx * cosH - dy * sinH
        const ry = 248 + dx * sinH + dy * cosH
        x += (rx - x) * v.wHocico
        y += (ry - y) * v.wHocico
      }

      // 6. Ondulación viva del pelaje de la melena y el arco
      if (v.wMelena > 0.001) {
        const ondaX = Math.sin(pose.faseMelena + y * 0.018) * 2.4 * pose.amplitudMelena
        const ondaY = Math.cos(pose.faseMelena + x * 0.02) * 1.4 * pose.amplitudMelena
        x += (ondaX - pose.empujeRugido * 3.2) * v.wMelena
        y += ondaY * v.wMelena
      }

      // 7. Postura global de cabeza/cuello (pivote 250, 370), avance depredador y respiración
      if (v.wCabeza > 0.001 && (radCab !== 0 || pose.empujeX !== 0)) {
        const dx = x - 250
        const dy = y - 370
        const rx = 250 + dx * cosC - dy * sinC + pose.empujeX
        const ry = 370 + dx * sinC + dy * cosC
        x += (rx - x) * v.wCabeza
        y += (ry - y) * v.wCabeza
      }

      x = 256 + (x - 256) * escala
      y = 270 + (y - 270) * escala - despYResp

      partes[i] = `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    }
    return `${partes.join('')}Z`
  })
}

export type ReaccionClickLince = 'rugido' | 'zarpazo' | 'alerta' | 'furia'

/**
 * Calcula la pose orgánica completa del lince en el instante `t` (segundos desde montaje),
 * combinando de forma continua:
 *  - Formación + despertar + rugido agresivo inicial (`0 .. 2.35 s`).
 *  - Reacciones variadas al clicar (`rugido`, `zarpazo`, `alerta` y `furia` por clics seguidos).
 *  - Vida continua en reposo (respiración sinusoidal, parpadeo felino asimétrico, alerta de orejas, pelaje vivo).
 *  - Seguimiento sutil del cursor (`miradaX`, `miradaY` en `[-1, 1]`).
 */
export function calcularPoseLince(
  t: number,
  tDesdeRugidoClick: number | null,
  miradaX = 0,
  miradaY = 0,
  reaccionClick: ReaccionClickLince = 'rugido',
): PoseLince {
  // Frente único de revelado: avanza fluido de 0.04 s a 1.12 s para que trazo y relleno vayan a la vez
  const revelado = interpolarTramo(t, 0.04, 1.12, 0, 1)
  const opacidadTrazo =
    t < 0.82
      ? interpolarTramo(t, 0, 0.2, 0.28, 0.98)
      : interpolarTramo(t, 0.82, 1.38, 0.98, 0)

  // Tensión micro-vibratoria de la mandíbula en el pico del rugido inicial (da fuerza real sin vibrar todo el logo)
  const envolventeTensionInicio =
    evaluarCurva(t, [
      [0.98, 0.0],
      [1.14, 1.0],
      [1.56, 0.85],
      [1.82, 0.0],
    ])
  const temblorInicio = Math.sin(t * 48) * 0.65 * envolventeTensionInicio

  // Entrada agresiva: acecho agachado -> abre ojo depredador -> embestida y rugido feroz -> asienta
  let mandibulaGrados =
    evaluarCurva(t, [
      [0.0, -9.5],
      [0.52, -7.2],
      [0.82, -3.5],
      [1.14, 15.8],
      [1.56, 13.2],
      [2.18, 0.0],
    ]) + temblorInicio

  let hocicoGrados = evaluarCurva(t, [
    [0.0, -1.0],
    [0.78, 0.2],
    [1.14, 5.6],
    [1.56, 4.2],
    [2.12, 0.0],
  ])

  let cabezaGrados = evaluarCurva(t, [
    [0.0, 5.2],
    [0.68, 2.2],
    [0.84, 3.0],
    [1.14, -5.4],
    [1.56, -3.6],
    [2.14, 0.0],
  ])

  let empujeX = evaluarCurva(t, [
    [0.0, -4.5],
    [0.76, -2.5],
    [1.14, 11.0],
    [1.58, 6.8],
    [2.16, 0.0],
  ])

  // Overlapping action: las orejas se aplanan atrás con fuerza felina al atacar
  let orejaDelGrados = evaluarCurva(t, [
    [0.0, -12.0],
    [0.7, 2.6],
    [1.18, -11.8],
    [1.62, -8.4],
    [2.28, 0.0],
  ])

  let orejaTrasGrados = evaluarCurva(t, [
    [0.0, -16.0],
    [0.74, 3.0],
    [1.22, -17.5],
    [1.66, -12.5],
    [2.34, 0.0],
  ])

  // Ojo afilado de depredador en el rugido
  let ojoApertura = evaluarCurva(t, [
    [0.0, 0.05],
    [0.3, 0.08],
    [0.64, 1.08],
    [0.86, 0.96],
    [1.14, 0.56],
    [1.58, 0.64],
    [2.12, 1.0],
  ])

  let empujeRugido = evaluarCurva(t, [
    [0.8, 0.0],
    [1.16, 1.35],
    [1.6, 0.95],
    [2.24, 0.0],
  ])

  let intensidadBrillo = evaluarCurva(t, [
    [0.85, 0.0],
    [1.16, 0.85],
    [1.6, 0.45],
    [2.2, 0.0],
  ])

  // Reacciones variadas al hacer clic sobre el escudo
  if (tDesdeRugidoClick !== null && tDesdeRugidoClick >= 0) {
    const tc = tDesdeRugidoClick
    if (reaccionClick === 'rugido' && tc < 1.38) {
      const temblor = Math.sin(tc * 50) * 0.65 * evaluarCurva(tc, [[0.24, 0], [0.36, 1], [0.76, 0.8], [0.98, 0]])
      mandibulaGrados +=
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.12, -3.4],
          [0.36, 15.6],
          [0.74, 12.2],
          [1.3, 0.0],
        ]) + temblor
      hocicoGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.36, 5.4],
        [0.74, 3.8],
        [1.24, 0.0],
      ])
      cabezaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.12, 2.2],
        [0.36, -5.2],
        [0.74, -3.2],
        [1.24, 0.0],
      ])
      empujeX += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.12, -3.5],
        [0.36, 10.5],
        [0.76, 5.5],
        [1.26, 0.0],
      ])
      orejaDelGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.4, -11.4],
        [0.8, -7.4],
        [1.34, 0.0],
      ])
      orejaTrasGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.42, -16.8],
        [0.82, -11.2],
        [1.38, 0.0],
      ])
      ojoApertura *= evaluarCurva(tc, [
        [0.0, 1.0],
        [0.34, 0.56],
        [0.76, 0.64],
        [1.22, 1.0],
      ])
      empujeRugido = Math.max(
        empujeRugido,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.38, 1.35],
          [0.78, 0.88],
          [1.32, 0.0],
        ]),
      )
      intensidadBrillo = Math.max(
        intensidadBrillo,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.36, 0.85],
          [0.8, 0.4],
          [1.3, 0.0],
        ]),
      )
    } else if (reaccionClick === 'zarpazo' && tc < 1.15) {
      // Mordisco rápido + sacudida de cabeza y látigo de orejas
      mandibulaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.16, 13.5],
        [0.32, -5.5],
        [0.54, 7.2],
        [0.78, -1.5],
        [1.1, 0.0],
      ])
      hocicoGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.16, 4.8],
        [0.34, 1.2],
        [0.54, 3.2],
        [1.05, 0.0],
      ])
      cabezaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.14, -4.6],
        [0.32, 4.2],
        [0.54, -2.6],
        [0.82, 1.0],
        [1.12, 0.0],
      ])
      empujeX += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.14, 12.0],
        [0.34, -2.0],
        [0.58, 4.5],
        [1.08, 0.0],
      ])
      orejaDelGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.18, -12.5],
        [0.4, 3.0],
        [0.64, -6.5],
        [1.14, 0.0],
      ])
      orejaTrasGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.2, -17.0],
        [0.44, 3.6],
        [0.68, -9.5],
        [1.15, 0.0],
      ])
      ojoApertura *= evaluarCurva(tc, [
        [0.0, 1.0],
        [0.16, 0.48],
        [0.36, 0.72],
        [0.62, 0.62],
        [1.08, 1.0],
      ])
      empujeRugido = Math.max(
        empujeRugido,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.18, 1.25],
          [0.56, 0.75],
          [1.1, 0.0],
        ]),
      )
      intensidadBrillo = Math.max(
        intensidadBrillo,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.18, 0.72],
          [0.55, 0.35],
          [1.05, 0.0],
        ]),
      )
    } else if (reaccionClick === 'alerta' && tc < 1.25) {
      // Acecho de francotirador: orejas arriba, ojo afilado y gruñido seco
      mandibulaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.24, -4.2],
        [0.62, 5.8],
        [0.92, 2.2],
        [1.22, 0.0],
      ])
      hocicoGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.24, 2.2],
        [0.62, 4.4],
        [1.18, 0.0],
      ])
      cabezaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.24, 4.0],
        [0.64, -1.8],
        [1.2, 0.0],
      ])
      empujeX += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.24, -4.0],
        [0.62, 6.2],
        [1.2, 0.0],
      ])
      orejaDelGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.2, 4.2],
        [0.64, -8.5],
        [1.22, 0.0],
      ])
      orejaTrasGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.22, 5.2],
        [0.66, -12.5],
        [1.25, 0.0],
      ])
      ojoApertura *= evaluarCurva(tc, [
        [0.0, 1.0],
        [0.2, 0.42],
        [0.72, 0.5],
        [1.2, 1.0],
      ])
      empujeRugido = Math.max(
        empujeRugido,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.62, 0.8],
          [1.2, 0.0],
        ]),
      )
      intensidadBrillo = Math.max(
        intensidadBrillo,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.24, 0.45],
          [0.65, 0.6],
          [1.2, 0.0],
        ]),
      )
    } else if (reaccionClick === 'furia' && tc < 1.65) {
      // Modo furia por clics seguidos: doble rugido máximo, melena desatada y brillo intenso
      const temblorFuria =
        Math.sin(tc * 62) * 0.9 * evaluarCurva(tc, [[0.18, 0], [0.34, 1], [1.1, 0.95], [1.42, 0]])
      mandibulaGrados +=
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.12, -4.5],
          [0.36, 17.5],
          [0.68, 10.5],
          [0.92, 16.8],
          [1.24, 11.2],
          [1.62, 0.0],
        ]) + temblorFuria
      hocicoGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.34, 6.2],
        [0.92, 6.0],
        [1.56, 0.0],
      ])
      cabezaGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.12, 3.2],
        [0.36, -6.2],
        [0.68, -2.5],
        [0.94, -5.8],
        [1.58, 0.0],
      ])
      empujeX += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.12, -4.5],
        [0.36, 13.5],
        [0.68, 7.0],
        [0.94, 12.5],
        [1.6, 0.0],
      ])
      orejaDelGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.38, -13.5],
        [0.96, -13.0],
        [1.62, 0.0],
      ])
      orejaTrasGrados += evaluarCurva(tc, [
        [0.0, 0.0],
        [0.4, -19.0],
        [0.98, -18.5],
        [1.65, 0.0],
      ])
      ojoApertura *= evaluarCurva(tc, [
        [0.0, 1.0],
        [0.3, 0.44],
        [1.1, 0.48],
        [1.58, 1.0],
      ])
      empujeRugido = Math.max(
        empujeRugido,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.38, 1.55],
          [0.98, 1.45],
          [1.62, 0.0],
        ]),
      )
      intensidadBrillo = Math.max(
        intensidadBrillo,
        evaluarCurva(tc, [
          [0.0, 0.0],
          [0.36, 1.0],
          [0.96, 1.0],
          [1.6, 0.0],
        ]),
      )
    }
  }

  // Vida continua orgánica (entra suavemente a partir de 1.6 s)
  const pesoVivo = interpolarTramo(t, 1.4, 2.4, 0.25, 1)
  const respiracion =
    evaluarCurva(t, [
      [0.0, -0.45],
      [0.72, 0.25],
      [1.16, 1.25],
      [2.16, 0.0],
    ]) +
    Math.sin((t - 2.16) * 1.22) * 0.42 * interpolarTramo(t, 2.0, 2.8, 0, 1)

  // Parpadeo felino asimétrico natural cada 6.6 s (cierre en 90 ms, apertura en 160 ms)
  if (t > 3.1) {
    const cicloOjo = (t - 3.1) % 6.6
    if (cicloOjo < 0.25) {
      const parpadeo = evaluarCurva(cicloOjo, [
        [0.0, 1.0],
        [0.085, 0.06],
        [0.25, 1.0],
      ])
      ojoApertura *= parpadeo
    }
  }

  // Micro-gesto felino de escucha en las orejas cada 7.8 s (con desfase entre trasera y delantera)
  if (t > 3.6) {
    const cicloOreja = (t - 3.6) % 7.8
    if (cicloOreja < 0.65) {
      orejaTrasGrados += evaluarCurva(cicloOreja, [
        [0.0, 0.0],
        [0.14, -4.8],
        [0.34, 1.2],
        [0.65, 0.0],
      ])
      orejaDelGrados += evaluarCurva(cicloOreja, [
        [0.05, 0.0],
        [0.2, -2.8],
        [0.42, 0.8],
        [0.65, 0.0],
      ])
    }
  }

  // Seguimiento sutil del ratón: inclina ligeramente la mirada y las orejas hacia el cursor
  cabezaGrados += (miradaY * 1.4 - miradaX * 0.8) * pesoVivo
  orejaDelGrados += miradaX * 1.6 * pesoVivo
  orejaTrasGrados += miradaX * 2.2 * pesoVivo
  mandibulaGrados += Math.sin(t * 1.22) * 0.45 * pesoVivo

  const faseMelena = t * 1.85
  const amplitudMelena = 0.38 + empujeRugido * 0.72
  const desplazamientoLuz =
    evaluarCurva(t, [
      [0.0, -0.1],
      [1.3, 0.07],
      [2.3, 0.0],
    ]) +
    Math.sin(t * 0.75) * 0.035 * pesoVivo +
    miradaX * 0.05 * pesoVivo -
    empujeRugido * 0.05

  return {
    mandibulaGrados,
    hocicoGrados,
    orejaDelGrados,
    orejaTrasGrados,
    ojoApertura,
    cabezaGrados,
    respiracion,
    faseMelena,
    amplitudMelena,
    empujeRugido,
    empujeX,
    intensidadBrillo,
    revelado,
    opacidadTrazo,
    desplazamientoLuz,
  }
}

export const POSE_NEUTRA_LINCE: PoseLince = {
  mandibulaGrados: 0,
  hocicoGrados: 0,
  orejaDelGrados: 0,
  orejaTrasGrados: 0,
  ojoApertura: 1,
  cabezaGrados: 0,
  respiracion: 0,
  faseMelena: 0,
  amplitudMelena: 0,
  empujeRugido: 0,
  empujeX: 0,
  intensidadBrillo: 0,
  revelado: 1,
  opacidadTrazo: 0,
  desplazamientoLuz: 0,
}
