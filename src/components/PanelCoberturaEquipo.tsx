import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Plus, ShieldAlert, Sparkles, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MAPA_TIERS, TIERS_AGENTE } from '../lib/agentPool'
import {
  calcularCoberturaRoles,
  detectarAlertasCobertura,
  recomendarQuintetosMapa,
  type QuintetoRecomendado,
} from '../lib/coberturaEquipo'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import { FotoAgente } from './MediaValorant'
import { Avatar, Elegir, IconoRol, Vacio } from './ui'

export function PanelCoberturaEquipo() {
  const { db, crear, avisar } = useStore()

  const mapasOrdenados = useMemo(
    () => [...db.mapas].sort((a, b) => Number(b.en_rotacion) - Number(a.en_rotacion) || a.nombre.localeCompare(b.nombre)),
    [db.mapas],
  )

  const [idsActivos, setIdsActivos] = useState<string[]>(() =>
    [...db.perfiles]
      .sort((a, b) => a.creado.localeCompare(b.creado))
      .slice(0, 5)
      .map((p) => p.id),
  )
  const [mapaId, setMapaId] = useState<string>(() => mapasOrdenados[0]?.id ?? '')
  const [guardandoClave, setGuardandoClave] = useState<string | null>(null)

  const quinteto = useMemo(
    () => db.perfiles.filter((p) => idsActivos.includes(p.id)).slice(0, 5),
    [db.perfiles, idsActivos],
  )

  const mapaSeleccionado = useMemo(
    () => mapasOrdenados.find((m) => m.id === mapaId) ?? mapasOrdenados[0],
    [mapasOrdenados, mapaId],
  )

  const cobertura = useMemo(() => calcularCoberturaRoles(db.perfiles, db.agentes), [db.perfiles, db.agentes])
  const alertas = useMemo(() => detectarAlertasCobertura(db), [db])

  const recomendaciones = useMemo(
    () =>
      mapaSeleccionado
        ? recomendarQuintetosMapa({
            mapa: mapaSeleccionado,
            quinteto,
            catalogo: db.agentes,
            composEquipo: db.composiciones,
          })
        : [],
    [mapaSeleccionado, quinteto, db.agentes, db.composiciones],
  )

  if (!db.perfiles.length) {
    return <Vacio>Añade jugadores a la plantilla para analizar la cobertura de roles y simular quintetos.</Vacio>
  }

  const alternarJugador = (id: string) => {
    setIdsActivos((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 5) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  const guardarCompoEnMapa = async (rec: QuintetoRecomendado) => {
    if (!mapaSeleccionado || guardandoClave) return
    setGuardandoClave(rec.clave)
    const ok = await crear('composiciones', {
      id: uid(),
      mapa_id: mapaSeleccionado.id,
      nombre: rec.origen === 'Equipo' ? `${rec.nombre} (Variante)` : rec.nombre,
      huecos: rec.huecos.map((h) => ({ agente: h.agente, perfil_id: h.perfilId })),
      notas: `Generada desde el Simulador de Quinteto (${rec.confort}% confort).`,
      creado: new Date().toISOString(),
    })
    setGuardandoClave(null)
    if (ok) avisar(`Composición guardada en ${mapaSeleccionado.nombre}`)
  }

  return (
    <div className="grid gap-6">
      {/* 1. Simulador "¿Quién juega hoy?" */}
      <section className="carta grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-rojo uppercase">Simulador táctico</p>
            <h2 className="mt-0.5 text-4xl">¿Quién juega hoy? · Mejor quinteto</h2>
            <p className="text-sm text-gris">
              Marca los jugadores conectados (hasta 5) y elige mapa: calculamos la asignación óptima cruzando vuestras compos y el meta VCT con el Agent Pool de cada uno.
            </p>
          </div>
          {mapaSeleccionado && (
            <div className="min-w-52">
              <Elegir
                valor={mapaSeleccionado.id}
                cambiar={setMapaId}
                opciones={mapasOrdenados.map((m) => ({
                  v: m.id,
                  t: m.en_rotacion ? m.nombre : `${m.nombre} (fuera rot.)`,
                }))}
              />
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold tracking-wider text-gris uppercase">
            Conectados hoy ({quinteto.length}/5 seleccionados)
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Jugadores disponibles hoy">
            {[...db.perfiles]
              .sort((a, b) => a.creado.localeCompare(b.creado))
              .map((p) => {
                const activo = idsActivos.includes(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => alternarJugador(p.id)}
                    className={`flex items-center gap-2.5 border px-3 py-2 text-left transition-colors ${
                      activo
                        ? 'border-rojo bg-rojo/12 text-hueso'
                        : 'border-linea bg-alza/60 text-gris hover:border-hueso/40 hover:text-hueso'
                    }`}
                  >
                    <Avatar perfil={p} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold leading-tight">{p.nombre}</span>
                      <span className="flex items-center gap-1 text-[11px] text-gris">
                        <IconoRol rol={p.rol_principal} size={11} />
                        {p.rol_principal}
                      </span>
                    </span>
                    {activo && <Check size={14} className="ml-1 text-rojo" aria-hidden />}
                  </button>
                )
              })}
          </div>
        </div>

        {!quinteto.length ? (
          <p className="border border-dashed border-linea p-4 text-sm text-gris">
            Selecciona al menos 1 jugador arriba para calcular la mejor composición en {mapaSeleccionado?.nombre ?? 'el mapa'}.
          </p>
        ) : !recomendaciones.length ? (
          <p className="border border-dashed border-linea p-4 text-sm text-gris">
            No hay composiciones de referencia para {mapaSeleccionado?.nombre}. Crea una en su ficha de mapa.
          </p>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {recomendaciones.map((rec, idx) => {
              const colorConfort =
                rec.confort >= 82 ? 'text-verde' : rec.confort >= 58 ? 'text-ambar' : 'text-rojo'
              return (
                <article
                  key={rec.clave}
                  className={`grid gap-3 border bg-fondo/55 p-4 ${
                    idx === 0 ? 'border-verde/60' : 'border-linea/80'
                  }`}
                >
                  <header className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {idx === 0 && (
                          <span className="bg-verde px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-fondo uppercase">
                            Mejor encaje
                          </span>
                        )}
                        <span className="ficha py-0! text-[11px]">
                          {rec.origen === 'Equipo' ? 'Vuestra compo' : 'Meta VCT'}
                        </span>
                        {rec.usoMeta !== null && (
                          <span className="text-xs text-gris tabular-nums">
                            {rec.usoMeta}% pick{rec.winrateMeta !== null ? ` · ${rec.winrateMeta}% WR` : ''}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-2xl">{rec.nombre}</h3>
                    </div>

                    <div className="text-right tabular-nums">
                      <span className={`block font-titulo text-4xl leading-none font-bold ${colorConfort}`}>
                        {rec.confort}%
                      </span>
                      <span className="text-[11px] text-gris">
                        {rec.enPool}/{rec.totalActivos} en pool · {rec.dominados} dom.
                      </span>
                    </div>
                  </header>

                  <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                    {rec.huecos.map((h) => {
                      const def = h.tier ? MAPA_TIERS[h.tier] : null
                      return (
                        <li
                          key={h.agente}
                          className={`border-t-2 bg-alza p-2 ${
                            !h.perfilId ? 'border-linea opacity-65' : def ? def.bordeTope : 'border-rojo/70'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <FotoAgente nombre={h.agente} tamano="xs" />
                            <span className="truncate font-titulo text-lg leading-none font-semibold">
                              {h.agente}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-xs font-semibold">
                            {h.jugadorNombre ?? 'Libre'}
                          </p>
                          {h.perfilId && (
                            <p className={`truncate text-[10px] ${def ? def.texto : 'text-rojo'}`}>
                              {def ? def.nombre : 'Fuera de pool'}
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>

                  <footer className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    {mapaSeleccionado && (
                      <Link
                        to={`/mapas/${mapaSeleccionado.id}`}
                        className="text-gris transition-colors hover:text-hueso"
                      >
                        Abrir {mapaSeleccionado.nombre} →
                      </Link>
                    )}
                    {rec.origen !== 'Equipo' && mapaSeleccionado && (
                      <button
                        type="button"
                        disabled={guardandoClave === rec.clave}
                        onClick={() => void guardarCompoEnMapa(rec)}
                        className="btn-gris btn-sm ml-auto"
                      >
                        <Plus size={13} aria-hidden />
                        Guardar en {mapaSeleccionado.nombre}
                      </button>
                    )}
                  </footer>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* 2. Alertas de Dependencia / Bus Factor */}
      <section className="carta grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-rojo" aria-hidden />
            <h2 className="text-3xl">Diagnóstico de plantilla y dependencias</h2>
          </div>
          <span className="text-xs text-gris">
            Detecta agentes clave sin suplente o roles con poca profundidad
          </span>
        </div>

        {alertas.length === 0 ? (
          <p className="flex items-center gap-2 border-l-4 border-verde bg-alza/60 px-4 py-3 text-sm text-hueso">
            <Sparkles size={16} className="shrink-0 text-verde" aria-hidden />
            Plantilla equilibrada: todos los roles tácticos y agentes de vuestras composiciones activas tienen respaldo sólido.
          </p>
        ) : (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {alertas.map((a) => (
              <li
                key={a.id}
                className={`border-l-4 bg-alza/70 px-4 py-3 ${
                  a.nivel === 'critico' ? 'border-rojo' : 'border-ambar'
                }`}
              >
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <AlertTriangle
                    size={14}
                    className={a.nivel === 'critico' ? 'text-rojo' : 'text-ambar'}
                    aria-hidden
                  />
                  {a.titulo}
                </p>
                <p className="mt-0.5 text-xs text-gris">{a.detalle}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Matriz Táctica por Rol */}
      <section className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-3xl">Matriz de cobertura por rol</h2>
            <p className="text-sm text-gris">
              Todos los agentes en el pool combinado del equipo agrupados por función táctica.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {TIERS_AGENTE.map((t) => (
              <span key={t.id} className={`flex items-center gap-1 font-semibold ${t.texto}`}>
                <Star size={11} aria-hidden />
                {t.nombre}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {cobertura.map((col) => (
            <article key={col.rol} className="carta grid content-start gap-3">
              <header className="flex items-center justify-between gap-2 border-b border-linea/70 pb-2.5">
                <div className="flex items-center gap-2">
                  <IconoRol rol={col.rol} size={18} />
                  <h3 className="text-3xl">{col.rol}</h3>
                </div>
                <span
                  className={`ficha py-0! text-xs font-semibold tabular-nums ${
                    col.jugadoresFuertes.length >= 2
                      ? 'text-verde'
                      : col.jugadoresFuertes.length === 1
                        ? 'text-ambar'
                        : 'text-rojo'
                  }`}
                >
                  <Users size={12} aria-hidden />
                  {col.jugadoresFuertes.length} {col.jugadoresFuertes.length === 1 ? 'especialista' : 'especialistas'}
                </span>
              </header>

              {col.agentesCubiertos.length === 0 ? (
                <p className="text-sm text-gris">Ningún jugador ha añadido agentes de {col.rol.toLowerCase()} a su pool todavía.</p>
              ) : (
                <ul className="divide-y divide-linea/50">
                  {col.agentesCubiertos.map((item) => (
                    <li key={item.agente} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="flex items-center gap-2">
                        <FotoAgente nombre={item.agente} tamano="xs" />
                        <span className="font-semibold">{item.agente}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.jugadores.map((j) => {
                          const def = MAPA_TIERS[j.tier]
                          return (
                            <Link
                              key={j.perfilId}
                              to={`/equipo/${j.perfilId}`}
                              title={`${j.nombre} · ${def.nombre}`}
                              className={`border-l-2 bg-alza px-2 py-0.5 text-xs transition-colors hover:bg-linea/70 ${def.borde} ${def.texto}`}
                            >
                              {j.nombre} <span className="opacity-70">({def.corto})</span>
                            </Link>
                          )
                        })}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {col.agentesSinCubrir.length > 0 && (
                <p className="border-t border-linea/50 pt-2 text-xs text-gris">
                  <span className="font-semibold text-hueso/80">Sin cubrir:</span>{' '}
                  {col.agentesSinCubrir.join(', ')}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
