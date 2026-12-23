import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, History, Pencil, Play, Users } from 'lucide-react'
import { XP } from '../data/niveles'
import type { PlantillaRutina } from '../data/rutinasEntreno'
import {
  comparativaRutina,
  cumpleObjetivoEjercicio,
  ejerciciosDePlantilla,
  formatearMarca,
  sesionesDeRutinaOrdenadas,
  valorDeEjercicioEnSesion,
} from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { fechaCorta, hoy, lunesDe, uid } from '../lib/util'
import type { RutinaEquipo } from '../types'
import { Borrar } from './ui'

export function HojaRutinaPersonalizada({
  plantilla,
  rutinaEquipo,
  alEditar,
  alIniciarCrono,
  alVerTodas,
}: {
  plantilla: PlantillaRutina
  rutinaEquipo: RutinaEquipo
  alEditar: () => void
  alIniciarCrono: () => void
  alVerTodas: () => void
}) {
  const { db, yo, crear, borrar, avisar } = useStore()
  const [borrador, setBorrador] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)

  const ejercicios = useMemo(() => ejerciciosDePlantilla(plantilla), [plantilla])
  const comp = useMemo(
    () => comparativaRutina(db.sesiones_rutina, db.rutinas_equipo, plantilla, yo!.id),
    [db.sesiones_rutina, db.rutinas_equipo, plantilla, yo],
  )
  const misSesiones = useMemo(
    () => sesionesDeRutinaOrdenadas(db.sesiones_rutina, plantilla.id, yo!.id),
    [db.sesiones_rutina, plantilla.id, yo],
  )
  const totalSesionesEquipo = useMemo(
    () => db.sesiones_rutina.filter((s) => s.rutina_id === plantilla.id).length,
    [db.sesiones_rutina, plantilla.id],
  )
  const autor = rutinaEquipo.creado_por ? db.perfiles.find((p) => p.id === rutinaEquipo.creado_por) : null
  const hechosSemana = useMemo(() => {
    const lunes = lunesDe(hoy())
    const cuentas = new Map<string, number>()
    for (const s of db.sesiones_rutina) {
      if (s.rutina_id !== plantilla.id || s.fecha < lunes) continue
      cuentas.set(s.perfil_id, (cuentas.get(s.perfil_id) ?? 0) + 1)
    }
    return db.perfiles
      .filter((p) => cuentas.has(p.id))
      .map((p) => ({ perfil: p, veces: cuentas.get(p.id)! }))
  }, [db.sesiones_rutina, db.perfiles, plantilla.id])

  const ultimas = misSesiones.slice(-4)
  const offset = Math.max(0, misSesiones.length - ultimas.length)

  const guardarNueva = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return

    const marcas: Record<string, number> = {}
    for (const ej of ejercicios) {
      const texto = (borrador[ej.id] ?? '').trim()
      if (!texto) continue
      const n = Number(texto)
      if (!Number.isFinite(n)) {
        avisar(`Revisa el número de "${ej.nombre}".`, true)
        return
      }
      marcas[ej.id] = n
    }

    if (ejercicios.length > 0 && Object.keys(marcas).length === 0) {
      avisar('Rellena al menos un hueco antes de guardar.', true)
      return
    }

    const marcaUnica = ejercicios.length === 1 ? (marcas[ejercicios[0].id] ?? null) : null
    setGuardando(true)
    const ok = await crear('sesiones_rutina', {
      id: uid(),
      perfil_id: yo!.id,
      rutina_id: plantilla.id,
      nombre_rutina: plantilla.nombre,
      fecha: hoy(),
      minutos: plantilla.minutos,
      marca: marcaUnica,
      unidad: ejercicios.length === 1 ? ejercicios[0].unidad : '',
      direccion: ejercicios.length === 1 ? ejercicios[0].direccion : 'mayor',
      marcas: ejercicios.length > 1 ? marcas : undefined,
      notas: '',
      creado: new Date().toISOString(),
    })
    setGuardando(false)
    if (ok) {
      setBorrador({})
      avisar(`Sesión guardada (+${XP.rutina} XP)`)
    }
  }

  return (
    <section className="carta grid gap-3 border-t-2 border-rojo">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-3xl break-words">{plantilla.nombre}</h3>
            <span className="ficha text-ambar">
              {autor ? `Publicada por ${autor.nombre}` : 'Del equipo'}
            </span>
            {plantilla.minutos && <span className="text-xs text-gris">~{plantilla.minutos} min</span>}
          </div>
          {plantilla.pasos && <p className="mt-0.5 text-sm text-gris break-words">{plantilla.pasos}</p>}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gris">
            <Users size={13} className="shrink-0" aria-hidden />
            {hechosSemana.length > 0 ? (
              <>
                <span>Esta semana:</span>
                {hechosSemana.map(({ perfil, veces }) => (
                  <span key={perfil.id} className="inline-flex items-center gap-1 bg-fondo px-2 py-0.5 font-medium text-verde">
                    <Check size={11} strokeWidth={3} aria-hidden />
                    {perfil.nombre}{veces > 1 ? ` ×${veces}` : ''}
                  </span>
                ))}
              </>
            ) : (
              <span>Nadie del equipo la ha hecho todavía esta semana.</span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {totalSesionesEquipo > 0 && (
            <button
              type="button"
              className="btn-gris py-1.5! text-xs!"
              onClick={alVerTodas}
            >
              <History size={14} aria-hidden />Ver todas ({totalSesionesEquipo})
            </button>
          )}
          <button
            type="button"
            className="btn-icono"
            title={`Iniciar cronómetro para ${plantilla.nombre}`}
            aria-label={`Iniciar cronómetro para ${plantilla.nombre}`}
            onClick={alIniciarCrono}
          >
            <Play size={15} />
          </button>
          <button className="btn-icono" aria-label={`Editar ${plantilla.nombre}`} onClick={alEditar}>
            <Pencil size={15} />
          </button>
          <Borrar que={plantilla.nombre} alBorrar={() => borrar('rutinas_equipo', rutinaEquipo.id)} />
        </div>
      </div>

      {ejercicios.length > 0 && (
        <form onSubmit={guardarNueva} className="grid gap-3">
          <div className="overflow-x-auto bg-fondo p-3">
            <table className="w-full min-w-[520px] text-sm tabular-nums">
              <thead>
                <tr className="border-b border-linea text-right text-xs text-gris">
                  <th className="py-1.5 pr-3 text-left font-medium">Ejercicio</th>
                  {ultimas.map((s, idx) => (
                    <th key={s.id} className="px-2 py-1.5 font-medium whitespace-nowrap">
                      <span className="block text-hueso">#{offset + idx + 1}</span>
                      <span className="block text-[11px] font-normal text-gris">{fechaCorta(s.fecha)}</span>
                    </th>
                  ))}
                  <th className="px-2 py-1.5 text-center font-medium text-rojo whitespace-nowrap">
                    Nueva (#{misSesiones.length + 1})
                  </th>
                  <th className="border-l border-linea px-2.5 py-1.5 font-medium text-hueso whitespace-nowrap">Tu media</th>
                  <th className="px-2 py-1.5 font-medium whitespace-nowrap">Equipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea/60">
                {ejercicios.map((ej, idxEj) => {
                  const repetido = ejercicios.filter((x) => x.nombre === ej.nombre).length > 1
                  const serie = repetido ? ejercicios.slice(0, idxEj + 1).filter((x) => x.nombre === ej.nombre).length : 0
                  const c = comp[idxEj]
                  const valores = ultimas.map((s) => valorDeEjercicioEnSesion(s, ej.id))

                  return (
                    <tr key={ej.id} className="text-right">
                      <td className="py-2 pr-3 text-left font-medium text-hueso">
                        <span className="block whitespace-nowrap">
                          {ej.nombre}{serie > 0 ? ` (#${serie})` : ''}
                        </span>
                        {ej.objetivo != null && (
                          <span className="block text-[11px] font-normal text-gris">
                            Bien: {ej.direccion === 'mayor' ? '≥' : '≤'} {formatearMarca(ej.objetivo, ej.unidad)}
                          </span>
                        )}
                      </td>

                      {valores.map((v, colIdx) => {
                        const prev = colIdx > 0 ? valores[colIdx - 1] : null
                        const mejora =
                          v !== null && prev !== null
                            ? ej.direccion === 'mayor'
                              ? v - prev
                              : prev - v
                            : null
                        const cumple = v !== null && ej.objetivo != null ? cumpleObjetivoEjercicio(v, ej.objetivo, ej.direccion) : null

                        return (
                          <td key={ultimas[colIdx].id} className="px-2 py-2 whitespace-nowrap">
                            {v === null ? (
                              <span className="text-gris">—</span>
                            ) : (
                              <span className="inline-flex items-center justify-end gap-1">
                                <span
                                  className={`font-semibold ${
                                    cumple === true ? 'text-verde' : cumple === false ? 'text-ambar' : 'text-hueso'
                                  }`}
                                >
                                  {v.toLocaleString('es-ES', { maximumFractionDigits: 1 })}
                                </span>
                                {mejora !== null && mejora !== 0 && (
                                  mejora > 0
                                    ? <ArrowUp size={11} className="text-verde" aria-hidden />
                                    : <ArrowDown size={11} className="text-rojo" aria-hidden />
                                )}
                              </span>
                            )}
                          </td>
                        )
                      })}

                      <td className="px-2 py-1.5 text-center">
                        <input
                          type="number"
                          step="any"
                          className="h-8 w-16 border border-linea bg-carta px-1.5 text-center text-xs text-hueso placeholder:text-gris focus:border-hueso focus:outline-none"
                          value={borrador[ej.id] ?? ''}
                          onChange={(e) => setBorrador((prev) => ({ ...prev, [ej.id]: e.target.value }))}
                          placeholder={ej.unidad || '—'}
                          aria-label={`${ej.nombre}${serie > 0 ? ` #${serie}` : ''}`}
                        />
                      </td>

                      <td className="border-l border-linea px-2.5 py-2 font-semibold text-hueso whitespace-nowrap">
                        {c?.miMedia != null ? formatearMarca(c.miMedia, ej.unidad) : <span className="text-gris">—</span>}
                      </td>
                      <td className="px-2 py-2 text-gris whitespace-nowrap">
                        {c?.mediaEquipo != null ? formatearMarca(c.mediaEquipo, ej.unidad) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={guardando} className="btn-rojo py-2! text-xs!">
              <Check size={15} />Guardar sesión (+{XP.rutina} XP)
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
