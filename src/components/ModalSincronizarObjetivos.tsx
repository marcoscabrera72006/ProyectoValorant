import { useMemo, useState } from 'react'
import { Check, Info, RefreshCw, Target } from 'lucide-react'
import { emparejarEquipoEnPartida, objetivosRellenablesDePartida } from '../lib/importarPartidas'
import { cumpleRegistro, formatearMetrica } from '../lib/objetivos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, uid } from '../lib/util'
import type { MetricaObjetivo, ModoImportacion, PartidaImportable, Perfil } from '../types'
import { FotoAgente } from './MediaValorant'
import { Modal, Pestanas, Vacio } from './ui'

const MODOS: { v: ModoImportacion; t: string }[] = [
  { v: 'all', t: 'Todas' },
  { v: 'competitive', t: 'Ranked' },
  { v: 'custom', t: 'Scrim / Custom' },
  { v: 'premier', t: 'Premier' },
]

/** Métricas que la API de HenrikDev no devuelve y por tanto siempre se rellenan a mano. */
const METRICAS_SOLO_MANUALES: ReadonlySet<MetricaObjetivo> = new Set([
  'kast',
  'utilidad',
  'muertes_utilidad',
  'personalizada',
])

/**
 * Modal para elegir manualmente qué partidas de Valorant sincronizar con los objetivos
 * activos de un jugador (Ranked, Scrim/Custom o Premier).
 */
export function ModalSincronizarObjetivos({
  perfil,
  cerrar,
}: {
  perfil: Perfil
  cerrar: () => void
}) {
  const { db, crear, avisar } = useStore()
  const [modo, setModo] = useState<ModoImportacion>('all')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultados, setResultados] = useState<PartidaImportable[] | null>(null)
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set())
  const [guardando, setGuardando] = useState(false)

  const objetivosActivos = useMemo(
    () => db.objetivos.filter((o) => o.perfil_id === perfil.id && o.estado === 'Activo'),
    [db.objetivos, perfil.id],
  )
  const objetivosManuales = useMemo(
    () => objetivosActivos.filter((o) => METRICAS_SOLO_MANUALES.has(o.metrica)),
    [objetivosActivos],
  )

  const pendientesDePartida = (m: PartidaImportable) => {
    const emparejados = emparejarEquipoEnPartida(m, [perfil])
    const todos = objetivosRellenablesDePartida(db, m, emparejados)
    const marcaUnica = `[${m.riot_match_id}]`
    const nuevos = todos.filter(
      (r) => !db.registros_objetivo.some((reg) => reg.objetivo_id === r.objetivo.id && reg.nota.includes(marcaUnica)),
    )
    return { emparejados, todos, nuevos }
  }

  const buscar = async () => {
    if (!backend.importarPartidas || !perfil.riot_id.trim()) return
    setCargando(true)
    setError(null)
    try {
      const lista = await backend.importarPartidas(perfil.riot_id, modo)
      setResultados(lista)
      // Preselecciona solo las partidas que aportan al menos 1 casilla nueva.
      const pre = new Set(lista.filter((m) => pendientesDePartida(m).nuevos.length > 0).map((m) => m.riot_match_id))
      setSeleccionadas(pre)
    } catch (e) {
      setError((e as Error).message)
    }
    setCargando(false)
  }

  const toggle = (matchId: string) => {
    setSeleccionadas((prev) => {
      const next = new Set(prev)
      if (next.has(matchId)) next.delete(matchId)
      else next.add(matchId)
      return next
    })
  }

  const aplicar = async () => {
    if (!resultados || !seleccionadas.size || guardando) return
    setGuardando(true)
    let casillas = 0
    for (const m of resultados) {
      if (!seleccionadas.has(m.riot_match_id)) continue
      const { nuevos } = pendientesDePartida(m)
      const marcaUnica = `[${m.riot_match_id}]`
      for (const r of nuevos) {
        const ok = await crear('registros_objetivo', {
          id: uid(),
          objetivo_id: r.objetivo.id,
          perfil_id: r.perfil.id,
          fecha: m.fecha,
          ambito: r.ambito,
          valor: r.valor,
          nota: `${m.mapa} (${m.favor}-${m.contra}) ${marcaUnica}`,
          creado: new Date().toISOString(),
        })
        if (ok) casillas++
      }
    }
    setGuardando(false)
    if (casillas > 0) {
      avisar(`${casillas} ${casillas === 1 ? 'casilla sincronizada' : 'casillas sincronizadas'} en los objetivos de ${perfil.nombre}`)
      cerrar()
    } else {
      avisar('No había casillas nuevas que añadir en las partidas seleccionadas.')
    }
  }

  return (
    <Modal titulo={`Sincronizar objetivos de ${perfil.nombre}`} cerrar={cerrar} grande>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3 bg-fondo p-3.5">
          <div className="grid gap-1.5">
            <span className="text-xs text-gris">Cuenta: <b className="text-hueso">{perfil.riot_id}</b></span>
            <Pestanas nombre="Modo de partida" valor={modo} cambiar={setModo} opciones={MODOS} />
          </div>
          <button type="button" className="btn-rojo" disabled={cargando} onClick={() => void buscar()}>
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            {cargando ? 'Buscando…' : 'Buscar partidas'}
          </button>
        </div>

        {objetivosManuales.length > 0 && (
          <p className="flex items-start gap-2 border-l-4 border-ambar bg-fondo px-3.5 py-2.5 text-xs text-gris">
            <Info size={14} className="mt-0.5 shrink-0 text-ambar" aria-hidden />
            <span>
              <b className="text-hueso">Nota del tracker:</b> HenrikDev rellena automáticamente <b className="text-hueso">% HS, ADR, ACS, Asist/ronda, K/D, FK y Muertes/ronda</b>.{' '}
              {objetivosManuales.map((o) => o.titulo).join(', ')} no vienen en la API de Riot y se apuntan a mano.
            </span>
          </p>
        )}

        {error && <p className="border-l-4 border-rojo bg-fondo px-4 py-3 text-sm text-rojo">{error}</p>}

        {resultados && !resultados.length && (
          <Vacio>No han salido partidas recientes con ese filtro. Prueba con «Todas».</Vacio>
        )}

        {resultados && resultados.length > 0 && (
          <div className="grid gap-3">
            <ul className="grid gap-2">
              {resultados.map((m) => {
                const { emparejados, todos, nuevos } = pendientesDePartida(m)
                const yaSincronizada = todos.length > 0 && nuevos.length === 0
                const sinAplicar = todos.length === 0
                const marcada = seleccionadas.has(m.riot_match_id)
                const ganada = m.favor > m.contra
                const miDato = emparejados[0]?.datos

                return (
                  <li
                    key={m.riot_match_id}
                    className={`grid gap-2 border-l-4 bg-fondo p-3.5 ${
                      yaSincronizada || sinAplicar
                        ? 'border-linea opacity-60'
                        : marcada
                          ? 'border-verde'
                          : 'border-linea'
                    }`}
                  >
                    <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <input
                          type="checkbox"
                          disabled={yaSincronizada || sinAplicar}
                          checked={marcada}
                          onChange={() => toggle(m.riot_match_id)}
                          className="size-4 accent-rojo"
                        />
                        {miDato && <FotoAgente nombre={miDato.agente} tamano="sm" />}
                        <span className={`font-titulo text-3xl leading-none font-semibold tabular-nums ${ganada ? 'text-verde' : 'text-rojo'}`}>
                          {m.favor}–{m.contra}
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 font-semibold">
                            <span>{m.mapa}</span>
                            <span className="ficha py-0! text-[11px]">{m.tipo}</span>
                            {yaSincronizada && (
                              <span className="inline-flex items-center gap-1 text-xs text-verde">
                                <Check size={12} />Ya sincronizada
                              </span>
                            )}
                            {sinAplicar && (
                              <span className="text-xs font-normal text-gris">Sin objetivos aplicables a este modo</span>
                            )}
                          </span>
                          <span className="block text-xs text-gris">
                            {fechaCorta(m.fecha)}
                            {miDato ? ` · ${miDato.k}/${miDato.d}/${miDato.a}` : ''}
                            {nuevos.length > 0 && (
                              <span className="ml-2 inline-flex items-center gap-1 text-ambar">
                                <Target size={11} aria-hidden />
                                Rellenará {nuevos.length} {nuevos.length === 1 ? 'casilla' : 'casillas'}
                              </span>
                            )}
                          </span>
                        </span>
                      </span>
                    </label>

                    {nuevos.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-7">
                        {nuevos.map((r) => {
                          const ok = cumpleRegistro(r.valor, r.objetivo.valor_meta, r.objetivo.direccion)
                          return (
                            <span
                              key={r.objetivo.id}
                              className={`ficha text-xs tabular-nums ${ok ? 'border-verde/40 text-verde' : 'border-ambar/40 text-ambar'}`}
                            >
                              <b className="font-medium text-hueso">{r.objetivo.titulo}:</b>{' '}
                              {formatearMetrica(r.valor, r.objetivo.unidad, r.objetivo.metrica)}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>

            <div className="flex justify-end border-t border-linea pt-3">
              <button
                type="button"
                className="btn-rojo"
                disabled={guardando || !seleccionadas.size}
                onClick={() => void aplicar()}
              >
                <Target size={15} />
                {guardando ? 'Sincronizando…' : `Sincronizar seleccionadas (${seleccionadas.size})`}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
