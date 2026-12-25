import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, TriangleAlert } from 'lucide-react'
import { ROLES } from '../data/juego'
import { codigosIgl, estadoDeTactica } from '../lib/stratbook'
import { useStore } from '../lib/store'
import type { Mapa, Tactica } from '../types'
import { FotoAgente } from './MediaValorant'
import { IconoRol, Modal, Vacio } from './ui'

function ListaLado({ titulo, tacticas }: { titulo: string; tacticas: Tactica[] }) {
  return (
    <section className="grid content-start gap-2.5">
      <h3 className="border-b border-linea/60 pb-1.5 text-2xl uppercase">
        {titulo} <span className="text-gris">({tacticas.length})</span>
      </h3>
      {!tacticas.length ? (
        <p className="text-xs text-gris">Sin tácticas activas en {titulo.toLowerCase()}.</p>
      ) : (
        <ul className="grid gap-2">
          {tacticas.map((t) => {
            const rolesConLinea = ROLES.filter((r) => Boolean(t.por_rol?.[r]?.trim()))
            return (
              <li key={t.id} className="grid gap-1.5 border border-linea/50 bg-fondo/75 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {t.codigo_igl && (
                    <span className="bg-rojo px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-fondo uppercase">
                      {t.codigo_igl}
                    </span>
                  )}
                  <b className="font-semibold text-hueso">{t.titulo}</b>
                  <span className="ficha py-0! text-[10px]">{t.tipo}</span>
                </div>

                {t.tipo === 'Reacción' && t.condicion && (
                  <p className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-ambar">SI:</span>
                    <span className="text-hueso/90">{t.condicion}</span>
                    <ArrowRight size={12} className="text-rojo" aria-hidden />
                    <span className="text-hueso">{t.descripcion}</span>
                  </p>
                )}

                {rolesConLinea.length > 0 ? (
                  <ul className="grid gap-1 pt-0.5 text-xs">
                    {rolesConLinea.map((r) => (
                      <li key={r} className="flex items-start gap-2">
                        <span className="inline-flex w-24 shrink-0 items-center gap-1.5 text-gris">
                          <IconoRol rol={r} size={13} />
                          {r}
                        </span>
                        <span className="text-hueso/95">{t.por_rol?.[r]}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  t.tipo !== 'Reacción' && (t.claves || t.descripcion) && (
                    <p className="line-clamp-3 text-xs text-hueso/85">{t.claves || t.descripcion}</p>
                  )
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * Vista rápida pre-partido (lectura en 15–30 s antes de cargar mapa):
 * composición asignada, glosario de códigos IGL, tácticas activas por lado
 * y recordatorio del último repaso post-scrim en ese mapa.
 */
export function ChuletaMapa({ mapa, cerrar }: { mapa: Mapa; cerrar: () => void }) {
  const { db } = useStore()
  const compos = useMemo(
    () => db.composiciones.filter((c) => c.mapa_id === mapa.id).sort((a, b) => a.creado.localeCompare(b.creado)),
    [db.composiciones, mapa.id],
  )
  const [compoId, setCompoId] = useState(compos[0]?.id ?? '')
  const compo = compos.find((c) => c.id === compoId) ?? compos[0]

  const tacticasMapa = useMemo(() => db.tacticas.filter((t) => t.mapa_id === mapa.id), [db.tacticas, mapa.id])
  const activas = useMemo(() => tacticasMapa.filter((t) => estadoDeTactica(t) === 'Activa'), [tacticasMapa])
  const ataque = useMemo(() => activas.filter((t) => t.lado === 'Ataque'), [activas])
  const defensa = useMemo(() => activas.filter((t) => t.lado === 'Defensa'), [activas])
  const codigos = useMemo(() => codigosIgl(tacticasMapa), [tacticasMapa])

  // Recordatorio del último scrim/torneo revisado en este mapa.
  const ultimoRepaso = useMemo(
    () =>
      db.partidas
        .filter(
          (p) =>
            p.mapa_id === mapa.id &&
            (p.tipo === 'Scrim' || p.tipo === 'Torneo') &&
            (Boolean(p.aar?.cambiar?.trim()) || (p.fallos_scrim?.length ?? 0) > 0),
        )
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))[0] ?? null,
    [db.partidas, mapa.id],
  )

  return (
    <Modal titulo={`Modo Partido · ${mapa.nombre}`} cerrar={cerrar} grande>
      <div className="grid gap-5">
        {ultimoRepaso && (
          <div className="flex items-start gap-2.5 border-l-4 border-ambar bg-fondo px-4 py-3 text-xs">
            <TriangleAlert size={15} className="mt-0.5 shrink-0 text-ambar" aria-hidden />
            <div className="grid gap-1">
              <p className="font-semibold text-ambar uppercase">Recordatorio del último scrim en {mapa.nombre}</p>
              {ultimoRepaso.aar?.cambiar && <p className="text-hueso">{ultimoRepaso.aar.cambiar}</p>}
              {ultimoRepaso.fallos_scrim && ultimoRepaso.fallos_scrim.length > 0 && (
                <p className="text-gris">Foco marcado: {ultimoRepaso.fallos_scrim.join(' · ')}</p>
              )}
            </div>
          </div>
        )}

        {/* Composición asignada */}
        <section className="grid gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-2xl uppercase">Composición</h3>
            {compos.length > 1 && (
              <select
                className="campo w-auto! py-1! text-xs!"
                value={compo?.id ?? ''}
                onChange={(e) => setCompoId(e.target.value)}
                aria-label="Elegir composición"
              >
                {compos.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            )}
          </div>
          {compo ? (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {compo.huecos.map((h, i) => {
                const jug = db.perfiles.find((p) => p.id === h.perfil_id)
                return (
                  <li key={i} className="flex items-center gap-2.5 border border-linea/50 bg-fondo p-2.5">
                    <FotoAgente nombre={h.agente} tamano="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-titulo text-xl leading-none font-bold">{h.agente ?? '–'}</p>
                      <p className="truncate text-xs text-gris">{jug?.nombre ?? 'Sin asignar'}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <Vacio>No hay ninguna composición guardada para {mapa.nombre}.</Vacio>
          )}
        </section>

        {/* Códigos IGL */}
        {codigos.length > 0 && (
          <section className="grid gap-2 border border-linea/50 bg-fondo/60 p-3.5">
            <h3 className="flex items-center gap-2 text-xl uppercase">
              <BookOpen size={16} className="text-rojo" aria-hidden />Códigos IGL
            </h3>
            <div className="flex flex-wrap gap-2">
              {codigos.map((t) => (
                <span key={t.id} className="ficha gap-2 text-xs">
                  <b className="font-bold text-rojo uppercase">{t.codigo_igl}</b>
                  <span className="text-hueso">{t.titulo}</span>
                  <span className="text-gris">({t.lado[0]})</span>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Tácticas activas: Ataque vs Defensa */}
        <div className="grid gap-5 lg:grid-cols-2">
          <ListaLado titulo="Ataque" tacticas={ataque} />
          <ListaLado titulo="Defensa" tacticas={defensa} />
        </div>
      </div>
    </Modal>
  )
}
