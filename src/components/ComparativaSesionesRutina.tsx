import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import type { PlantillaRutina } from '../data/rutinasEntreno'
import {
  cumpleObjetivoEjercicio,
  ejerciciosDePlantilla,
  esMejorMarca,
  formatearMarca,
  sesionesDeRutinaOrdenadas,
  valorDeEjercicioEnSesion,
} from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { fechaCorta } from '../lib/util'
import { Modal, Vacio } from './ui'

export function ComparativaSesionesRutina({
  plantilla,
  cerrar,
}: {
  plantilla: PlantillaRutina
  cerrar: () => void
}) {
  const { db, yo } = useStore()
  const [jugadorId, setJugadorId] = useState<string>(yo!.id)

  const ejercicios = useMemo(() => ejerciciosDePlantilla(plantilla), [plantilla])
  const sesiones = useMemo(
    () => sesionesDeRutinaOrdenadas(db.sesiones_rutina, plantilla.id, jugadorId),
    [db.sesiones_rutina, plantilla.id, jugadorId],
  )

  const jugadoresConDatos = useMemo(() => {
    const ids = new Set(db.sesiones_rutina.filter((s) => s.rutina_id === plantilla.id).map((s) => s.perfil_id))
    return db.perfiles.filter((p) => p.id === yo!.id || ids.has(p.id))
  }, [db.sesiones_rutina, db.perfiles, plantilla.id, yo])

  return (
    <Modal titulo={`Comparativa · ${plantilla.nombre}`} cerrar={cerrar}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gris">
            {sesiones.length === 0
              ? 'Sin sesiones registradas.'
              : sesiones.length === 1
                ? '1 sesión registrada. Haz una segunda para ver tu evolución.'
                : `Comparando tus ${sesiones.length} sesiones de izquierda (primera) a derecha (última).`}
          </p>
          <select
            className="campo w-auto!"
            aria-label="Jugador a comparar"
            value={jugadorId}
            onChange={(e) => setJugadorId(e.target.value)}
          >
            {jugadoresConDatos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}
              </option>
            ))}
          </select>
        </div>

        {!sesiones.length ? (
          <Vacio>Este jugador todavía no ha registrado sesiones de esta rutina.</Vacio>
        ) : !ejercicios.length ? (
          <Vacio>Esta rutina no tiene ejercicios con puntuación numérica.</Vacio>
        ) : (
          <div className="overflow-x-auto bg-fondo p-3">
            <table className="w-full min-w-[460px] text-sm tabular-nums">
              <thead>
                <tr className="border-b border-linea text-right text-xs text-gris">
                  <th className="py-2 pr-3 text-left font-medium">Ejercicio</th>
                  {sesiones.map((s, idx) => (
                    <th key={s.id} className="px-2 py-2 font-medium whitespace-nowrap">
                      <span className="block text-hueso">#{idx + 1}</span>
                      <span className="block text-[11px] font-normal text-gris">{fechaCorta(s.fecha)}</span>
                    </th>
                  ))}
                  <th className="border-l border-linea px-2.5 py-2 font-medium text-hueso whitespace-nowrap">Media</th>
                  <th className="px-2 py-2 font-medium text-verde whitespace-nowrap">Mejor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea/60">
                {ejercicios.map((ej, idxEj) => {
                  const repetido = ejercicios.filter((x) => x.nombre === ej.nombre).length > 1
                  const serie = repetido ? ejercicios.slice(0, idxEj + 1).filter((x) => x.nombre === ej.nombre).length : 0
                  const valores = sesiones.map((s) => valorDeEjercicioEnSesion(s, ej.id))
                  const validos = valores.filter((v): v is number => v !== null)
                  const media = validos.length ? validos.reduce((a, b) => a + b, 0) / validos.length : null
                  const mejor = validos.length
                    ? validos.reduce((best, v) => (esMejorMarca(v, best, ej.direccion) ? v : best), validos[0])
                    : null

                  return (
                    <tr key={ej.id} className="text-right">
                      <td className="py-2.5 pr-3 text-left align-top font-medium text-hueso">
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
                        const esMejor = v !== null && mejor !== null && v === mejor && validos.length > 1
                        const cumple = v !== null && ej.objetivo != null ? cumpleObjetivoEjercicio(v, ej.objetivo, ej.direccion) : null

                        return (
                          <td key={sesiones[colIdx].id} className="px-2 py-2 align-top whitespace-nowrap">
                            {v === null ? (
                              <span className="text-gris">—</span>
                            ) : (
                              <>
                                <span
                                  className={`block font-semibold ${
                                    cumple === true || esMejor
                                      ? 'text-verde'
                                      : cumple === false
                                        ? 'text-ambar'
                                        : 'text-hueso'
                                  }`}
                                >
                                  {formatearMarca(v, ej.unidad)}
                                </span>
                                {mejora !== null && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 text-[11px] ${
                                      mejora > 0 ? 'text-verde' : mejora < 0 ? 'text-rojo' : 'text-gris'
                                    }`}
                                  >
                                    {mejora > 0 ? <ArrowUp size={10} aria-hidden /> : mejora < 0 ? <ArrowDown size={10} aria-hidden /> : <Minus size={10} aria-hidden />}
                                    {mejora !== 0 && Math.abs(mejora).toLocaleString('es-ES', { maximumFractionDigits: 1 })}
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                        )
                      })}

                      <td className="border-l border-linea px-2.5 py-2 align-top font-semibold text-hueso whitespace-nowrap">
                        {media !== null ? formatearMarca(media, ej.unidad) : '—'}
                      </td>
                      <td className="px-2 py-2 align-top font-semibold text-verde whitespace-nowrap">
                        {mejor !== null ? formatearMarca(mejor, ej.unidad) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  )
}
