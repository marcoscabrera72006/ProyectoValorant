import { useId } from 'react'
import { cumpleRegistro, formatearMetrica, textoMeta } from '../lib/objetivos'
import { fechaCorta } from '../lib/util'
import type { Objetivo, RegistroObjetivo } from '../types'

const W = 340
const H = 112
const PAD_X = 16
const PAD_Y = 18

/**
 * Gráfica SVG limpia de evolución por partidas con relleno degradado y línea de meta.
 * Usa exclusivamente tokens de `src/index.css` y cero librerías externas.
 */
export function GraficaObjetivo({ objetivo, registros }: { objetivo: Objetivo; registros: RegistroObjetivo[] }) {
  const gradId = useId()
  const ultimos = [...registros]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado.localeCompare(b.creado))
    .slice(-12)

  const etiquetaMeta = textoMeta(objetivo.valor_meta, objetivo.unidad, objetivo.direccion, objetivo.metrica)

  if (!ultimos.length) {
    return (
      <div className="relative grid h-28 place-items-center bg-fondo px-4 text-center">
        <div className="pointer-events-none absolute inset-x-4 top-1/2 border-t border-dashed border-linea" aria-hidden />
        <span className="relative bg-fondo px-2.5 text-xs text-gris">
          Meta {etiquetaMeta} · Apunta tu primera partida abajo
        </span>
      </div>
    )
  }

  const valores = [...ultimos.map((r) => r.valor), objetivo.valor_meta]
  let min = Math.min(...valores)
  let max = Math.max(...valores)
  if (min === max) {
    const margen = Math.max(1, Math.abs(min) * 0.2)
    min -= margen
    max += margen
  } else {
    const margen = (max - min) * 0.2
    min -= margen
    max += margen
  }

  const yDe = (v: number) => PAD_Y + ((max - v) / (max - min)) * (H - PAD_Y * 2)
  const xDe = (i: number) =>
    ultimos.length === 1
      ? W / 2
      : PAD_X + (i / (ultimos.length - 1)) * (W - PAD_X * 2)

  const yMeta = yDe(objetivo.valor_meta)
  const puntos = ultimos.map((r, i) => ({
    r,
    x: xDe(i),
    y: yDe(r.valor),
    cumple: cumpleRegistro(r.valor, objetivo.valor_meta, objetivo.direccion),
  }))

  const polilinea = puntos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const area =
    puntos.length > 1
      ? `M ${puntos[0].x.toFixed(1)} ${H} L ${puntos.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} L ${puntos[puntos.length - 1].x.toFixed(1)} ${H} Z`
      : ''
  const ultimo = puntos[puntos.length - 1]
  const colorUltimo = ultimo.cumple ? 'var(--color-verde)' : 'var(--color-ambar)'

  return (
    <div className="bg-fondo px-2 pt-2 pb-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full overflow-visible" role="img" aria-label={`Evolución de ${objetivo.titulo}`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-hueso)" stopOpacity="0.14" />
            <stop offset="100%" stopColor="var(--color-hueso)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Línea horizontal de referencia de la meta */}
        <line
          x1={0}
          x2={W}
          y1={yMeta}
          y2={yMeta}
          stroke="var(--color-linea)"
          strokeWidth="1.25"
          strokeDasharray="4 4"
        />
        <text x={W - 4} y={Math.max(11, yMeta - 4)} textAnchor="end" fill="var(--color-gris)" fontSize="9.5">
          Meta {etiquetaMeta}
        </text>

        {/* Área sutil + curva */}
        {area && <path d={area} fill={`url(#${gradId})`} />}
        {puntos.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--color-hueso)"
            strokeOpacity="0.75"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polilinea}
          />
        )}

        {/* Puntos por partida */}
        {puntos.map((p) => (
          <circle
            key={p.r.id}
            cx={p.x}
            cy={p.y}
            r={p === ultimo ? 4.5 : 3.25}
            fill={p.cumple ? 'var(--color-verde)' : 'var(--color-ambar)'}
            stroke="var(--color-fondo)"
            strokeWidth="1.5"
          >
            <title>
              {`${formatearMetrica(p.r.valor, objetivo.unidad, objetivo.metrica)} · ${p.r.ambito} · ${fechaCorta(p.r.fecha)}`}
            </title>
          </circle>
        ))}

        {/* Valor actual sobre el último punto */}
        <text
          x={Math.min(W - 24, Math.max(24, ultimo.x))}
          y={ultimo.y < 22 ? ultimo.y + 15 : ultimo.y - 8}
          textAnchor="middle"
          fill={colorUltimo}
          fontSize="10.5"
          fontWeight="600"
        >
          {formatearMetrica(ultimo.r.valor, objetivo.unidad, objetivo.metrica)}
        </text>
      </svg>
    </div>
  )
}
