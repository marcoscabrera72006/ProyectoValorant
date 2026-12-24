import type { KeyboardEvent, PointerEvent } from 'react'
import { escalaDe, indiceEn, puntosDe, sitioEnX, type OpcionesEscala } from '../lib/graficas'

/** Una medida a lo largo de las sesiones. La sesión señalada la lleva quien la usa: así todas las gráficas marcan la misma. */
export function GraficaLinea({ titulo, nota, valores, etiquetas, extremos, formato, eje, escala: opciones, activa, activar }: {
  titulo: string; nota: string; valores: (number | null)[]; etiquetas: string[]
  /** Lo que se lee debajo, en cada punta. */
  extremos: string[]
  formato: (n: number) => string; eje: (n: number) => string; escala: OpcionesEscala
  activa: number | null; activar: (i: number | null) => void
}) {
  const total = valores.length
  const escala = escalaDe(valores.filter((v) => v !== null), opciones)
  const puntos = puntosDe(valores, escala)
  const ultimo = puntos.at(-1)
  const marcado = activa === null ? undefined : puntos.find((p) => p.i === activa)
  // Lo señalado se lee en la cabecera de la gráfica: un cuadro flotante taparía las de alrededor.
  const leido = activa === null ? ultimo : marcado

  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const caja = e.currentTarget.getBoundingClientRect()
    activar(indiceEn((e.clientX - caja.left) / caja.width, total))
  }
  const tecla = (e: KeyboardEvent) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!paso) return
    e.preventDefault()
    activar(Math.max(0, Math.min(total - 1, (activa ?? total - 1) + paso)))
  }

  return (
    <figure className="grid min-w-0 content-start gap-3">
      <figcaption className="flex items-end justify-between gap-4">
        <span className="min-w-0"><b className="block">{titulo}</b><span className="block truncate text-sm text-gris">{activa === null ? nota : etiquetas[activa]}</span></span>
        <span className="shrink-0 text-right">
          <span className="block font-titulo text-3xl leading-none font-semibold">{leido ? formato(leido.valor) : '–'}</span>
          <span className="block text-xs text-gris">{activa === null ? 'la última' : leido ? 'esta sesión' : 'sin dato'}</span>
        </span>
      </figcaption>
      {!ultimo ? <p className="grid h-36 place-items-center bg-fondo px-4 text-center text-sm text-gris">Aún no hay datos para esta gráfica.</p> : (
        <div className="flex gap-2">
          <div aria-hidden className="relative h-36 w-10 shrink-0 text-right text-xs text-gris tabular-nums">
            {escala.marcas.map((m) => (
              <span key={m} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 * (1 - (m - escala.min) / (escala.max - escala.min))}%` }}>{eje(m)}</span>
            ))}
          </div>
          <div className="min-w-0 flex-1 px-2">
            <div role="group" tabIndex={0} className="relative h-36 touch-pan-y"
              aria-label={`${titulo}: ${etiquetas[activa ?? ultimo.i]}, ${leido ? formato(leido.valor) : 'sin dato'}. Con las flechas cambias de sesión.`}
              onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => activar(null)} onBlur={() => activar(null)} onKeyDown={tecla}>
              {escala.marcas.map((m) => (
                <span key={m} className="absolute inset-x-0 h-px bg-linea/50" style={{ top: `${100 * (1 - (m - escala.min) / (escala.max - escala.min))}%` }} />
              ))}
              {activa !== null && <span className="absolute inset-y-0 w-px bg-gris" style={{ left: `${sitioEnX(activa, total)}%` }} />}
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                <polyline points={puntos.map((p) => `${p.x},${p.y}`).join(' ')} vectorEffect="non-scaling-stroke"
                  className="fill-none stroke-rojo stroke-2" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              {puntos.filter((p) => p === ultimo || p === marcado).map((p) => (
                <span key={p.i} className="absolute size-3 -translate-1/2 rounded-full border-2 border-carta bg-rojo" style={{ left: `${p.x}%`, top: `${p.y}%` }} />
              ))}
            </div>
            <p className="mt-1.5 flex justify-between text-xs text-gris">{extremos.map((t, i) => <span key={i}>{t}</span>)}</p>
          </div>
        </div>
      )}
    </figure>
  )
}
