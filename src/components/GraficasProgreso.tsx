import type { CeldaCalor, EjeRendimiento } from '../lib/analitica'
import { fechaCorta } from '../lib/util'

const CLASE_NIVEL: Record<CeldaCalor['nivel'], string> = {
  0: 'bg-fondo border border-linea/40',
  1: 'bg-verde/30',
  2: 'bg-verde/60',
  3: 'bg-verde',
}

/** Mapa de calor de actividad diaria de las últimas 10 semanas (estilo GitHub). */
export function MapaCalor({ celdas }: { celdas: CeldaCalor[] }) {
  const diasActivos = celdas.filter((c) => c.actividad > 0).length
  const semanas: CeldaCalor[][] = []
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7))

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm text-gris">{diasActivos} días con actividad en 10 semanas</span>
        <span className="flex items-center gap-1 text-[11px] text-gris" aria-hidden>
          Menos
          {([0, 1, 2, 3] as const).map((n) => (
            <span key={n} className={`inline-block size-2.5 ${CLASE_NIVEL[n]}`} />
          ))}
          Más
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-grid grid-flow-col gap-1">
          {semanas.map((sem, idx) => (
            <div key={idx} className="grid grid-rows-7 gap-1">
              {sem.map((c) => (
                <span
                  key={c.fecha}
                  title={`${fechaCorta(c.fecha)}: ${c.actividad ? `${c.actividad} ptos de entreno` : 'sin actividad'}`}
                  className={`size-3.5 ${CLASE_NIVEL[c.nivel]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Gráfico Radar SVG de 4 ejes (Aim · Objetivos · Táctica · Constancia). */
export function RadarRendimiento({ ejes }: { ejes: EjeRendimiento[] }) {
  const cx = 110
  const cy = 96
  const radio = 66
  const angulos = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]

  const punto = (i: number, escala: number) => {
    const a = angulos[i]
    return { x: cx + Math.cos(a) * radio * escala, y: cy + Math.sin(a) * radio * escala }
  }

  const poligono = (escala: number) =>
    angulos.map((_, i) => {
      const p = punto(i, escala)
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    }).join(' ')

  const poligonoDatos = ejes
    .map((e, i) => {
      const p = punto(i, Math.max(0.08, e.valor / 100))
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    })
    .join(' ')

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[13.5rem_1fr]">
      <svg viewBox="0 0 220 192" className="mx-auto w-full max-w-56" role="img" aria-label="Radar de rendimiento en 4 ejes">
        {/* Niveles guía */}
        {[0.33, 0.66, 1].map((esc) => (
          <polygon key={esc} points={poligono(esc)} fill="none" stroke="var(--color-linea)" strokeWidth="1" opacity={esc === 1 ? 0.9 : 0.45} />
        ))}
        {/* Ejes */}
        {angulos.map((_, i) => {
          const p = punto(i, 1)
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="var(--color-linea)" strokeWidth="1" opacity="0.6" />
        })}

        {/* Área del jugador */}
        <polygon
          points={poligonoDatos}
          fill="var(--color-rojo)"
          fillOpacity="0.22"
          stroke="var(--color-rojo)"
          strokeWidth="2"
        />

        {/* Vértices */}
        {ejes.map((e, i) => {
          const p = punto(i, Math.max(0.08, e.valor / 100))
          return <circle key={e.nombre} cx={p.x} cy={p.y} r="3.5" fill="var(--color-hueso)" stroke="var(--color-rojo)" strokeWidth="1.5" />
        })}

        {/* Etiquetas */}
        <text x={cx} y={18} textAnchor="middle" fill="var(--color-hueso)" fontSize="11" fontWeight="600">{ejes[0]?.nombre}</text>
        <text x={cx + radio + 10} y={cy + 4} textAnchor="start" fill="var(--color-hueso)" fontSize="11" fontWeight="600">{ejes[1]?.nombre}</text>
        <text x={cx} y={cy + radio + 18} textAnchor="middle" fill="var(--color-hueso)" fontSize="11" fontWeight="600">{ejes[2]?.nombre}</text>
        <text x={cx - radio - 10} y={cy + 4} textAnchor="end" fill="var(--color-hueso)" fontSize="11" fontWeight="600">{ejes[3]?.nombre}</text>
      </svg>

      <ul className="grid gap-2.5 text-sm">
        {ejes.map((e) => (
          <li key={e.nombre} className="grid gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{e.nombre}</span>
              <span className="text-xs text-gris">{e.detalle}</span>
            </div>
            <div className="h-2 bg-fondo">
              <div className="h-full bg-rojo transition-all" style={{ width: `${e.valor}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
