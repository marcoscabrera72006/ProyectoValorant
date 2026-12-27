import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Hourglass, Minus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DIAS_CONSTANCIA, MINIMO_PODIO, PREMIOS, type ClavePremio } from '../data/premios'
import { cierreDe, clasificacion, cuentaAtras, nombreSemana, premiosDePuesto, semanaDe, semanasCerradas, tendencia } from '../lib/semanaAim'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { deISO, num } from '../lib/util'
import type { SemanaAim } from '../types'
import { MuestraPremio } from './Premio'
import { PremiosPorReclamar } from './Premios'
import { Vacio } from './ui'

/** La hora, puesta al día cada medio minuto. */
function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  return ahora
}

function Tendencia({ fila }: { fila: SemanaAim }) {
  const { db } = useStore()
  const t = tendencia(db, fila)
  if (t === null) return null
  if (typeof t === 'string') return <span className="shrink-0 text-[13px] text-gris">{t === 'nuevo' ? 'Nuevo' : 'Vuelve'}</span>
  const [Icono, tono, texto] = t > 0 ? [ArrowUp, 'text-verde', `Sube ${t}`] as const : t < 0 ? [ArrowDown, 'text-rojo', `Baja ${-t}`] as const : [Minus, 'text-gris', 'Igual que la última semana'] as const
  return (
    <span className={`inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold tabular-nums ${tono}`} title={texto}>
      <Icono size={15} aria-hidden /><span className="sr-only">{texto}</span>{t !== 0 && <span aria-hidden>{Math.abs(t)}</span>}
    </span>
  )
}

const TONO_PUESTO = ['text-ambar', 'text-hueso', 'text-hueso']

function Clasificacion({ filas, enJuego }: { filas: SemanaAim[]; enJuego: boolean }) {
  const { db, yo } = useStore()
  const faltan = db.perfiles.filter((p) => !filas.some((f) => f.perfil_id === p.id)).map((p) => p.nombre)
  const lider = filas[0]?.puntos ?? 0
  return (
    <>
      <ol className="grid grid-cols-1 gap-1">
        {filas.map((f) => {
          const mia = f.perfil_id === yo!.id
          const perfil = db.perfiles.find((p) => p.id === f.perfil_id)
          return (
            <li key={f.id} className={`relative flex items-center gap-3 border-l-4 px-3 py-2.5 ${mia ? 'border-rojo bg-alza' : 'border-transparent bg-fondo'}`}>
              {/* Lo que lleva de los puntos del primero. */}
              <span aria-hidden className={`absolute bottom-0 left-0 h-0.5 ${f.puesto === 1 ? 'bg-ambar' : 'bg-linea'}`} style={{ width: `${lider ? (100 * f.puntos) / lider : 0}%` }} />
              <span className={`w-7 shrink-0 pt-1 text-center font-titulo text-4xl leading-none font-semibold tabular-nums ${TONO_PUESTO[f.puesto - 1] ?? 'text-gris'}`}>{f.puesto}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <Link to={`/equipo/${f.perfil_id}`} className="truncate font-semibold hover:underline">{perfil?.nombre}</Link>
                  {mia && <span className="shrink-0 text-gris">(yo)</span>}
                  <Tendencia fila={f} />
                </p>
                <p className="flex flex-wrap gap-x-4 text-sm text-gris">
                  <span>Gridshot {f.gridshot ? num(f.gridshot, 0) : 'sin jugar'}</span>
                  <span>Microshot {f.microshot ? num(f.microshot, 0) : 'sin jugar'}</span>
                  <span>{num(f.precision)} % de precisión</span>
                </p>
              </div>
              <span className="pt-1 font-titulo text-3xl leading-none font-semibold tabular-nums">{num(f.puntos, 0)}<span className="sr-only"> puntos</span></span>
            </li>
          )
        })}
      </ol>
      {enJuego && !!faltan.length && <p className="text-sm break-words text-gris">Sin marca esta semana: {faltan.join(', ')}.</p>}
      {!enJuego && filas.length < MINIMO_PODIO && <p className="text-sm text-gris">Solo jugó uno, así que esa semana no hubo podio.</p>}
    </>
  )
}

/** Los días que llevo jugando esta semana, para el premio de constancia. */
function MiConstancia({ dias }: { dias: number }) {
  const conseguido = dias >= DIAS_CONSTANCIA
  return (
    <div className="flex items-center gap-3 bg-fondo p-3">
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: DIAS_CONSTANCIA }, (_, i) => <span key={i} className={`h-6 w-2.5 ${i < dias ? 'bg-rojo' : 'bg-linea'}`} />)}
      </div>
      <p className="text-sm">
        {conseguido ? `Has jugado ${dias} días esta semana: la insignia es tuya cuando se cierre.`
          : dias ? `Llevas ${dias} de ${DIAS_CONSTANCIA} días para la insignia.` : `Juega ${DIAS_CONSTANCIA} días distintos y te llevas la insignia.`}
      </p>
    </div>
  )
}

function ListaPremios({ dias }: { dias: number }) {
  const grupos: [string, ClavePremio[]][] = [
    ['1.º', premiosDePuesto(1)], ['2.º y 3.º', premiosDePuesto(2)], [`${DIAS_CONSTANCIA} días jugando`, ['insignia-constancia']],
  ]
  return (
    <section className="carta grid content-start gap-4">
      <div>
        <h2 className="text-3xl">Premios de la semana</h2>
        <p className="text-sm text-gris">Se reparten al cerrar, el lunes a las 00:00, y se lucen en la vitrina de tu perfil.</p>
      </div>
      {grupos.map(([quien, claves]) => (
        <div key={quien} className="grid gap-2">
          <h3 className="text-xl text-gris">{quien}</h3>
          {claves.map((c) => (
            <div key={c} className="flex items-center gap-3">
              <MuestraPremio clave={c} />
              <p className="min-w-0"><b className="block font-semibold">{PREMIOS[c].nombre}</b><span className="text-sm text-gris">{TIPO[PREMIOS[c].tipo]}</span></p>
            </div>
          ))}
        </div>
      ))}
      <MiConstancia dias={dias} />
      <p className="text-sm text-gris">Hace falta que jueguen al menos {MINIMO_PODIO} para que haya podio.</p>
    </section>
  )
}
const TIPO = { marco: 'Marco para tu vitrina', titulo: 'Título bajo tu nombre', insignia: 'Insignia junto a tu rango' } as const

/** La semana de aim: clasificación en marcha, semanas anteriores y premios. */
export function SemanaDeAim({ ocultarReclamar = false }: { ocultarReclamar?: boolean } = {}) {
  const { db, yo } = useStore()
  const ahora = useAhora()
  const actual = semanaDe(ahora)
  const semanas = [actual, ...semanasCerradas(db).filter((s) => s !== actual)]
  const [elegida, setElegida] = useState<string | null>(null)
  const i = Math.max(0, semanas.indexOf(elegida ?? actual))
  const semana = semanas[i]
  const enJuego = i === 0
  const filas = clasificacion(db, semana)
  const misDias = db.aim_semana.find((f) => f.perfil_id === yo!.id && f.semana === actual)?.dias ?? 0

  if (backend.pendientes.has('semanas_aim')) return <Vacio>La semana de aim todavía no está activada: falta crear sus tablas en Supabase.</Vacio>
  return (
    <div className="grid grid-cols-1 gap-4">
      {!ocultarReclamar && <PremiosPorReclamar />}
      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="carta grid grid-cols-1 content-start gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-4xl">{enJuego ? 'Esta semana' : i === 1 ? 'Semana anterior' : `Hace ${Math.round((deISO(actual).getTime() - deISO(semana).getTime()) / 6048e5)} semanas`}</h2>
              <p className="text-gris">{nombreSemana(semana)[0].toUpperCase() + nombreSemana(semana).slice(1)}</p>
            </div>
            <div className="-mr-2 flex shrink-0">
              <button className="btn-icono disabled:opacity-30" disabled={i === semanas.length - 1} onClick={() => setElegida(semanas[i + 1])} aria-label="Semana más antigua" title="Semana más antigua"><ChevronLeft size={20} /></button>
              <button className="btn-icono disabled:opacity-30" disabled={enJuego} onClick={() => setElegida(i === 1 ? null : semanas[i - 1])} aria-label="Semana más reciente" title="Semana más reciente"><ChevronRight size={20} /></button>
            </div>
          </div>
          {enJuego && (
            <p className="flex flex-wrap items-center gap-x-2 border border-ambar/35 bg-fondo px-3 py-2">
              <Hourglass size={16} className="text-ambar" aria-hidden />
              <span>Cierra en <b className="tabular-nums">{cuentaAtras(cierreDe(actual), ahora)}</b></span>
              <span className="text-sm text-gris">lunes a las 00:00, hora de España</span>
            </p>
          )}
          {filas.length ? <Clasificacion filas={filas} enJuego={enJuego} />
            : <Vacio accion={<Link to="/entrenamiento?ver=aim" className="btn-rojo">Jugar la primera</Link>}>Nadie ha jugado todavía esta semana. Con una partida de 60 segundos ya eres el primero.</Vacio>}
          <p className="text-sm text-gris">Tus puntos son tu mejor partida de la semana en Gridshot más la mejor en Microshot, de las de 60 segundos. Si hay empate, gana la mejor precisión.</p>
        </section>
        <ListaPremios dias={misDias} />
      </div>
    </div>
  )
}

/** Cómo voy esta semana, en una línea. Para la pestaña del calentamiento. */
export function MiSemanaAim() {
  const { db, yo } = useStore()
  const ahora = useAhora()
  if (backend.pendientes.has('semanas_aim')) return null
  const semana = semanaDe(ahora)
  const filas = clasificacion(db, semana)
  const mia = filas.find((f) => f.perfil_id === yo!.id)
  const delante = mia && filas[mia.puesto - 2]
  const nombreDe = (f: SemanaAim) => db.perfiles.find((p) => p.id === f.perfil_id)?.nombre
  return (
    <Link to="/entrenamiento?ver=semana" className="mb-4 flex items-center gap-3 border border-ambar/40 bg-carta px-4 py-3 transition-colors hover:bg-alza">
      <p className="min-w-0 flex-1">
        <b className="font-semibold">{mia ? `Vas ${mia.puesto}.º esta semana` : filas.length ? 'Aún no tienes marca esta semana' : 'Nadie ha jugado todavía esta semana'}</b>
        <span className="text-gris">
          {delante ? `, a ${num(delante.puntos - mia.puntos, 0)} puntos de ${nombreDe(delante)}` : ''}. Cierra en {cuentaAtras(cierreDe(semana), ahora)}.
        </span>
      </p>
      <ChevronRight size={20} className="shrink-0 text-gris" aria-hidden />
    </Link>
  )
}
