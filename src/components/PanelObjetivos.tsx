import { useMemo, useState } from 'react'
import { ChevronDown, Plus, RefreshCw, Sparkles, UserPlus } from 'lucide-react'
import { emparejarEquipoEnPartida, objetivosRellenablesDePartida } from '../lib/importarPartidas'
import {
  etiquetaNivel,
  siguienteEscalonValor,
  sugerirObjetivosParaPerfil,
  textoMeta,
  type SugerenciaObjetivo,
} from '../lib/objetivos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { uid } from '../lib/util'
import type { AmbitoObjetivo, Objetivo } from '../types'
import { FilaObjetivo } from './FilaObjetivo'
import { FormObjetivo, type BorradorObjetivo } from './FormObjetivo'
import { MiNivel } from './MiNivel'
import { Pestanas, Vacio } from './ui'

type FiltroAmbito = 'Todos' | Exclude<AmbitoObjetivo, 'Ambos'>

export function PanelObjetivos() {
  const { db, yo, crear, avisar } = useStore()
  const [estado, setEstado] = useState<Objetivo['estado']>('Activo')
  const [quien, setQuien] = useState<string>(yo!.id)
  const [ambito, setAmbito] = useState<FiltroAmbito>('Todos')
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false)
  const [sincronizando, setSincronizando] = useState(false)
  const [form, setForm] = useState<{ objetivo?: Objetivo; borrador?: BorradorObjetivo; proponiendo?: boolean } | null>(null)
  const primerCompi = db.perfiles.find((p) => p.id !== yo!.id)

  /** Trae las últimas Rankeds (Solo/Duo/Trio) del jugador y rellena sus objetivos sin tocar Partidas del equipo. */
  const sincronizarRankeds = async () => {
    if (!backend.importarPartidas || !perfilSeleccionado.riot_id.trim() || sincronizando) return
    setSincronizando(true)
    try {
      const partidas = await backend.importarPartidas(perfilSeleccionado.riot_id, 'competitive')
      let nuevasCasillas = 0
      for (const m of partidas) {
        const emparejados = emparejarEquipoEnPartida(m, [perfilSeleccionado])
        const rellenables = objetivosRellenablesDePartida(db, m, emparejados)
        for (const r of rellenables) {
          const marcaUnica = `[${m.riot_match_id}]`
          const yaRegistrado = db.registros_objetivo.some(
            (reg) => reg.objetivo_id === r.objetivo.id && reg.nota.includes(marcaUnica),
          )
          if (yaRegistrado) continue
          const ok = await crear('registros_objetivo', {
            id: uid(),
            objetivo_id: r.objetivo.id,
            perfil_id: r.perfil.id,
            fecha: m.fecha,
            ambito: 'Ranked',
            valor: r.valor,
            nota: `${m.mapa} (${m.favor}-${m.contra}) ${marcaUnica}`,
            creado: new Date().toISOString(),
          })
          if (ok) nuevasCasillas++
        }
      }
      avisar(
        nuevasCasillas > 0
          ? `${nuevasCasillas} ${nuevasCasillas === 1 ? 'casilla sincronizada' : 'casillas sincronizadas'} desde Rankeds de ${perfilSeleccionado.nombre}`
          : 'Sin casillas nuevas en las últimas Rankeds (o ya estaban sincronizadas)',
      )
    } catch (e) {
      avisar((e as Error).message, true)
    }
    setSincronizando(false)
  }

  const perfilSeleccionado = db.perfiles.find((p) => p.id === quien) ?? yo!

  const registrosPorObjetivo = useMemo(() => {
    const mapa = new Map<string, typeof db.registros_objetivo>()
    for (const r of db.registros_objetivo) {
      const lista = mapa.get(r.objetivo_id)
      if (lista) lista.push(r)
      else mapa.set(r.objetivo_id, [r])
    }
    return mapa
  }, [db.registros_objetivo])

  const filtradosBase = useMemo(
    () =>
      db.objetivos.filter((o) => {
        if (quien && o.perfil_id !== quien) return false
        if (ambito !== 'Todos' && o.ambito !== 'Ambos' && o.ambito !== ambito) return false
        return true
      }),
    [db.objetivos, quien, ambito],
  )

  const lista = useMemo(
    () => filtradosBase.filter((o) => o.estado === estado).sort((a, b) => b.creado.localeCompare(a.creado)),
    [filtradosBase, estado],
  )

  const cuentaEstado = (e: Objetivo['estado']) => filtradosBase.filter((o) => o.estado === e).length

  const sugerenciasDisponibles = useMemo(() => {
    if (!quien || estado !== 'Activo') return []
    const metricasActivas = new Set(
      db.objetivos.filter((o) => o.perfil_id === quien && o.estado === 'Activo').map((o) => o.metrica),
    )
    return sugerirObjetivosParaPerfil(perfilSeleccionado).filter((s) => !metricasActivas.has(s.metrica))
  }, [db.objetivos, perfilSeleccionado, quien, estado])

  const activarEnUnClic = async (s: SugerenciaObjetivo) => {
    const ok = await crear('objetivos', {
      id: uid(),
      perfil_id: perfilSeleccionado.id,
      propuesto_por: perfilSeleccionado.id === yo!.id ? null : yo!.id,
      ambito: s.ambito,
      modo: s.modo,
      metrica: s.metrica,
      titulo: s.titulo,
      unidad: s.unidad,
      direccion: s.direccion,
      valor_meta: s.valor_meta,
      partidas_meta: s.partidas_meta,
      rango_ref: perfilSeleccionado.rango ?? null,
      estado: 'Activo',
      notas: s.motivo,
      creado: new Date().toISOString(),
    })
    if (ok) avisar(`Añadido a la ficha de ${perfilSeleccionado.nombre}`)
  }

  const abrirSubirListon = (o: Objetivo) => {
    setForm({
      borrador: {
        perfil_id: o.perfil_id,
        ambito: o.ambito,
        modo: o.modo,
        metrica: o.metrica,
        titulo: o.titulo,
        unidad: o.unidad,
        direccion: o.direccion,
        valor_meta: siguienteEscalonValor(o),
        partidas_meta: o.partidas_meta,
        notas: o.notas,
      },
    })
  }

  const faltaSql = backend.pendientes.has('objetivos') || backend.pendientes.has('registros_objetivo')

  return (
    <div className="grid gap-5">
      <MiNivel />

      {faltaSql && (
        <p className="border-l-4 border-ambar bg-carta px-4 py-3 text-sm text-gris">
          Falta aplicar el nuevo bloque de <code className="text-hueso">supabase/schema.sql</code> en Supabase para guardar objetivos y registros en la nube.
        </p>
      )}

      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select className="campo w-auto!" aria-label="Ficha de jugador" value={quien} onChange={(e) => setQuien(e.target.value)}>
            <option value="">Todo el equipo</option>
            {db.perfiles.map((p) => (
              <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (mi ficha)` : `Ficha de ${p.nombre}`}</option>
            ))}
          </select>

          <Pestanas nombre="Ámbito" valor={ambito} cambiar={setAmbito} opciones={['Todos', 'Ranked', 'Scrim'] as const} />

          <Pestanas
            nombre="Estado"
            valor={estado}
            cambiar={setEstado}
            opciones={[
              { v: 'Activo', t: `Activos (${cuentaEstado('Activo')})` },
              { v: 'Completado', t: `Superados (${cuentaEstado('Completado')})` },
            ]}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {backend.importarPartidas && quien && perfilSeleccionado.riot_id.trim() && (
            <button
              type="button"
              className="btn-gris"
              disabled={sincronizando}
              onClick={() => void sincronizarRankeds()}
              title="Rellena los objetivos numéricos con las últimas Rankeds de este jugador (sin mezclar con Partidas del equipo)"
            >
              <RefreshCw size={15} className={sincronizando ? 'animate-spin' : ''} />
              {sincronizando ? 'Sincronizando…' : 'Sincronizar Rankeds'}
            </button>
          )}
          {primerCompi && (
            <button
              className="btn-gris"
              onClick={() =>
                setForm({
                  proponiendo: true,
                  borrador: { perfil_id: quien && quien !== yo!.id ? quien : primerCompi.id },
                })
              }
            >
              <UserPlus size={16} />Proponer a un compi
            </button>
          )}
          <button className="btn-rojo" onClick={() => setForm({ borrador: quien ? { perfil_id: quien } : undefined })}>
            <Plus size={17} />Añadir fila
          </button>
        </div>
      </div>

      {/* Recomendados en 1 clic */}
      {sugerenciasDisponibles.length > 0 && (() => {
        const abiertas = !lista.length || mostrarSugerencias
        return (
          <section className="grid gap-3 border-l-4 border-ambar bg-carta px-5 py-3.5">
            <button
              type="button"
              onClick={() => setMostrarSugerencias((v) => !v)}
              className="flex flex-wrap items-center justify-between gap-2 text-left"
              aria-expanded={abiertas}
            >
              <span className="inline-flex items-center gap-2 font-titulo text-2xl leading-none font-semibold">
                <Sparkles size={17} className="text-ambar" aria-hidden />
                Recomendados para {perfilSeleccionado.nombre}
              </span>
              <span className="inline-flex items-center gap-2 text-xs text-gris">
                {perfilSeleccionado.rol_principal} · {etiquetaNivel(perfilSeleccionado.rango)}
                {lista.length > 0 && <ChevronDown size={15} className={`transition-transform ${abiertas ? 'rotate-180' : ''}`} aria-hidden />}
              </span>
            </button>

            {abiertas && (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {sugerenciasDisponibles.map((s) => (
                  <button
                    key={s.metrica}
                    type="button"
                    onClick={() => void activarEnUnClic(s)}
                    className="flex items-center justify-between gap-3 bg-fondo p-3 text-left transition-colors hover:bg-alza"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.titulo}</p>
                      <p className="text-xs text-gris">
                        <span className="font-semibold text-verde">{textoMeta(s.valor_meta, s.unidad, s.direccion, s.metrica)}</span> · {s.ambito}
                      </p>
                    </div>
                    <Plus size={16} className="shrink-0 text-gris" aria-hidden />
                  </button>
                ))}
              </div>
            )}
          </section>
        )
      })()}

      {/* Ficha principal en filas */}
      {!lista.length ? (
        <Vacio accion={<button className="btn-rojo" onClick={() => setForm({ borrador: quien ? { perfil_id: quien } : undefined })}><Plus size={16} />Añadir primera fila</button>}>
          {estado === 'Activo'
            ? 'Tu ficha está vacía. Añade una fila (casillas Sí/No o dato numérico) o pulsa un recomendado arriba.'
            : 'Todavía no hay objetivos superados aquí.'}
        </Vacio>
      ) : (
        <section className="bg-carta">
          <div className="hidden grid-cols-[minmax(190px,1.2fr)_minmax(260px,2fr)_auto] items-center gap-3 border-b border-linea px-5 py-2.5 text-xs font-semibold text-gris uppercase lg:grid">
            <span>Objetivo</span>
            <span>Casillas por partida (rellena o marca ✓/✕)</span>
            <span className="text-right">Progreso · XP</span>
          </div>
          <ul className="divide-y divide-linea">
            {lista.map((o) => (
              <FilaObjetivo
                key={o.id}
                objetivo={o}
                registros={registrosPorObjetivo.get(o.id) ?? []}
                mostrarJugador={!quien}
                alEditar={() => setForm({ objetivo: o })}
                alSubirListon={() => abrirSubirListon(o)}
              />
            ))}
          </ul>
        </section>
      )}

      {form && <FormObjetivo objetivo={form.objetivo} borrador={form.borrador} proponiendo={form.proponiendo} cerrar={() => setForm(null)} />}
    </div>
  )
}
