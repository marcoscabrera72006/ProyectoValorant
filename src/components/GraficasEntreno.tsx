import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { Cuenta } from '../lib/progreso'

export interface FilaGrafica extends Cuenta {
  clave: string
  nombre: string
  /** Nombre completo para el globo y la tabla, si en el eje va abreviado. */
  largo?: string
  /** Segunda línea junto al nombre, solo en las barras tumbadas. */
  nota?: string
}

const SERIES = [
  { clave: 'sesiones', nombre: 'Sesiones', color: 'var(--color-sesiones)', fondo: 'bg-sesiones' },
  { clave: 'objetivos', nombre: 'Fallos corregidos', color: 'var(--color-objetivos)', fondo: 'bg-objetivos' },
] as const

/** Hasta el siguiente múltiplo de 4, para que las marcas del eje sean enteras y vayan a saltos iguales. */
const techo = (max: number) => Math.max(4, Math.ceil(max / 4) * 4)
const SOMBRA = { fill: 'var(--color-alza)', stroke: 'none' }
const LETRA = { fontSize: 13, fill: 'var(--color-gris)' }

function Globo({ active, payload }: TooltipContentProps) {
  const fila = payload?.[0]?.payload as FilaGrafica | undefined
  if (!active || !fila) return null
  return (
    <div className="grid gap-1 border border-linea bg-fondo px-3 py-2 text-sm">
      <p className="text-gris">{fila.largo ?? fila.nombre}</p>
      {SERIES.map((s) => (
        <p key={s.clave} className="flex items-center gap-2">
          <span className={`h-0.5 w-3 ${s.fondo}`} aria-hidden /><b>{fila[s.clave]}</b><span className="text-gris">{s.nombre.toLowerCase()}</span>
        </p>
      ))}
    </div>
  )
}

/** Nombre de cada barra tumbada, con su nota debajo. Se recorta para que no pise las barras. */
function Rotulo({ y, index, filas, ancho }: { y?: number | string; index?: number; filas: FilaGrafica[]; ancho: number }) {
  const fila = filas[index ?? 0]
  if (!fila) return null
  const alto = 36
  return (
    <foreignObject x={0} y={Number(y) - alto / 2} width={ancho - 8} height={alto}>
      <div className="grid h-full content-center text-[13px] leading-tight">
        <span className="truncate" title={fila.nombre}>{fila.nombre}</span>
        {fila.nota && <span className="truncate text-gris">{fila.nota}</span>}
      </div>
    </foreignObject>
  )
}

function Columnas({ filas }: { filas: FilaGrafica[] }) {
  return (
    <BarChart responsive data={filas} style={{ width: '100%', height: 260 }} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barGap={2} barCategoryGap="22%">
      <CartesianGrid vertical={false} stroke="var(--color-linea)" />
      <XAxis dataKey="nombre" tick={LETRA} tickLine={false} axisLine={{ stroke: 'var(--color-linea)' }} interval="equidistantPreserveStart" minTickGap={4} />
      <YAxis width={28} tick={LETRA} tickLine={false} axisLine={false} allowDecimals={false} tickCount={5} domain={[0, techo]} />
      <Tooltip content={Globo} cursor={SOMBRA} />
      {SERIES.map((s) => <Bar key={s.clave} dataKey={s.clave} name={s.nombre} fill={s.color} maxBarSize={24} radius={[4, 4, 0, 0]} animationDuration={400} />)}
    </BarChart>
  )
}

function Tumbadas({ filas }: { filas: FilaGrafica[] }) {
  const ancho = 150
  return (
    <BarChart responsive layout="vertical" data={filas} style={{ width: '100%', height: 52 * filas.length + 8 }} margin={{ top: 4, right: 32, bottom: 4, left: 0 }} barGap={2} barCategoryGap="22%">
      <XAxis type="number" hide domain={[0, techo]} />
      <YAxis type="category" dataKey="clave" width={ancho} interval={0} tickLine={false} axisLine={{ stroke: 'var(--color-linea)' }}
        tick={(p: { y?: number | string; index?: number }) => <Rotulo y={p.y} index={p.index} filas={filas} ancho={ancho} />} />
      <Tooltip content={Globo} cursor={SOMBRA} />
      {SERIES.map((s) => (
        <Bar key={s.clave} dataKey={s.clave} name={s.nombre} fill={s.color} maxBarSize={14} radius={[0, 4, 4, 0]} animationDuration={400}>
          <LabelList dataKey={s.clave} position="right" fill="var(--color-hueso)" fontSize={13} />
        </Bar>
      ))}
    </BarChart>
  )
}

/** Sesiones y fallos corregidos: en columnas si es a lo largo del tiempo, tumbadas si se comparan nombres. */
export default function GraficaEntreno({ titulo, texto, primera, filas, forma, vacio }: {
  titulo: string; texto: string; primera: string; filas: FilaGrafica[]; forma: 'columnas' | 'tumbadas'; vacio: ReactNode | null
}) {
  return (
    <section className="carta grid min-w-0 content-start gap-4">
      <div>
        <h3 className="text-3xl">{titulo}</h3>
        <p className="text-gris">{texto}</p>
      </div>
      {vacio ?? (
        <>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {SERIES.map((s) => <li key={s.clave} className="flex items-center gap-2"><span className={`size-3 ${s.fondo}`} aria-hidden />{s.nombre}</li>)}
          </ul>
          {forma === 'columnas' ? <Columnas filas={filas} /> : <Tumbadas filas={filas} />}
          <details className="text-sm">
            <summary className="w-fit cursor-pointer text-gris hover:text-hueso">Ver los números</summary>
            <table className="mt-3 w-full text-left">
              <thead className="text-gris">
                <tr><th className="py-1 font-medium">{primera}</th>{SERIES.map((s) => <th key={s.clave} className="py-1 pl-3 text-right font-medium">{s.nombre}</th>)}</tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.clave} className="border-t border-linea">
                    <th className="py-1.5 font-normal break-words">{f.largo ?? f.nombre}{f.nota && <span className="text-gris"> ({f.nota})</span>}</th>
                    {SERIES.map((s) => <td key={s.clave} className="py-1.5 pl-3 text-right tabular-nums">{f[s.clave]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  )
}
