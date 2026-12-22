import { useMemo, useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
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
import { FormObjetivo, type BorradorObjetivo } from './FormObjetivo'
import { TarjetaObjetivo } from './TarjetaObjetivo'
import { Pestanas, Vacio } from './ui'

type FiltroAmbito = 'Todos' | Exclude<AmbitoObjetivo, 'Ambos'>

export function PanelObjetivos() {
  const { db, yo, crear, avisar } = useStore()
  const [estado, setEstado] = useState<Objetivo['estado']>('Activo')
  const [quien, setQuien] = useState<string>(yo!.id)
  const [ambito, setAmbito] = useState<FiltroAmbito>('Todos')
  const [form, setForm] = useState<{ objetivo?: Objetivo; borrador?: BorradorObjetivo } | null>(null)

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

  // Sugerencias en 1 clic que todavía no están activas en la ficha del jugador seleccionado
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
    <div className="grid gap-6">
      {faltaSql && (
        <p className="border-l-4 border-ambar bg-carta px-4 py-3 text-sm text-gris">
          Falta aplicar el nuevo bloque de <code className="text-hueso">supabase/schema.sql</code> en Supabase para guardar objetivos y registros en la nube.
        </p>
      )}

      {/* Barra superior simple: elegir ficha + filtros + botón personalizado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select className="campo w-auto!" aria-label="Ficha de jugador" value={quien} onChange={(e) => setQuien(e.target.value)}>
            <option value="">Todo el equipo</option>
            {db.perfiles.map((p) => (
              <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (mi ficha)` : `Ficha de ${p.nombre}`}</option>
            ))}
          </select>

          <Pestanas
            nombre="Ámbito"
            valor={ambito}
            cambiar={setAmbito}
            opciones={['Todos', 'Ranked', 'Scrim'] as const}
          />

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

        <button className="btn-rojo" onClick={() => setForm({ borrador: quien ? { perfil_id: quien } : undefined })}>
          <Plus size={17} />Personalizado
        </button>
      </div>

      {/* Activación rápida en 1 clic adaptada al rango y rol (sin formularios) */}
      {sugerenciasDisponibles.length > 0 && (
        <section className="grid gap-3 border-l-4 border-ambar bg-carta p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-2xl">
              <Sparkles size={18} className="text-ambar" aria-hidden />
              Recomendados para {perfilSeleccionado.nombre}
            </h2>
            <span className="text-xs text-gris">
              {perfilSeleccionado.rol_principal} · {etiquetaNivel(perfilSeleccionado.rango)} · Pulsa para añadir a la ficha
            </span>
          </div>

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
        </section>
      )}

      {/* Fichas con gráficas */}
      {!lista.length ? (
        <Vacio>
          {estado === 'Activo'
            ? 'Pulsa cualquiera de los objetivos recomendados arriba para estrenar tu ficha, o crea uno personalizado.'
            : 'Todavía no hay objetivos superados aquí.'}
        </Vacio>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {lista.map((o) => (
            <TarjetaObjetivo
              key={o.id}
              objetivo={o}
              registros={registrosPorObjetivo.get(o.id) ?? []}
              mostrarJugador={!quien}
              alEditar={() => setForm({ objetivo: o })}
              alSubirListon={() => abrirSubirListon(o)}
            />
          ))}
        </div>
      )}

      {form && <FormObjetivo objetivo={form.objetivo} borrador={form.borrador} cerrar={() => setForm(null)} />}
    </div>
  )
}
