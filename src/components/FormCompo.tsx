import { useMemo, useState } from 'react'
import { Check, Sparkles, Star, TriangleAlert, Users, X } from 'lucide-react'
import { COMPOS_META, type PresetCompoMeta } from '../data/composMeta'
import { ROLES } from '../data/juego'
import { MAPA_TIERS, tierDeAgente } from '../lib/agentPool'
import { sugerirJugadoresParaCompo } from '../lib/composMeta'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { Composicion, Hueco, Mapa, Rol } from '../types'
import { FotoAgente } from './MediaValorant'
import { PresetsMetaCompo } from './PresetsMetaCompo'
import { Campo, Formulario, IconoRol, Modal, Pestanas } from './ui'

type FiltroRol = 'Todos' | Rol

export function Balance({ huecos, mapaNombre }: { huecos: Hueco[]; mapaNombre?: string }) {
  const { db } = useStore()
  const roles = huecos.map((h) => db.agentes.find((a) => a.nombre === h.agente)?.rol).filter(Boolean) as Rol[]
  const faltan = ROLES.filter((r) => !roles.includes(r))

  // Comfort del roster por tiers de dominio: Dominado / Sólido / Aprendiendo.
  const asignados = huecos.filter((h) => h.agente && h.perfil_id)
  let nDom = 0
  let nSol = 0
  let nApr = 0
  for (const h of asignados) {
    const p = db.perfiles.find((x) => x.id === h.perfil_id)
    const t = p ? tierDeAgente(p, h.agente) : null
    if (t === 'dominado') nDom++
    else if (t === 'solido') nSol++
    else if (t === 'aprendiendo') nApr++
  }
  const enPool = nDom + nSol + nApr
  const resumenComfort = [
    nDom ? `${nDom} dom.` : '',
    nSol ? `${nSol} sól.` : '',
    nApr ? `${nApr} apr.` : '',
  ].filter(Boolean).join(' · ')

  // Coincidencia con el meta Tier 1/2 de VLR.gg para ese mapa.
  const agentesElegidos = huecos.map((h) => h.agente).filter((a): a is string => Boolean(a))
  const claveCompo = agentesElegidos.length === 5 ? [...agentesElegidos].map((a) => a.toLowerCase()).sort().join('|') : ''
  const metaMatch = mapaNombre && claveCompo
    ? (COMPOS_META[mapaNombre] ?? []).find(
        (preset) => [...preset.agentes].map((a) => a.toLowerCase()).sort().join('|') === claveCompo,
      )
    : undefined

  return (
    <div className="grid gap-1.5 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        {ROLES.map((r) => {
          const n = roles.filter((x) => x === r).length
          return <span key={r} className={`ficha ${n ? '' : 'opacity-50'}`}><IconoRol rol={r} size={13} />{r} {n}</span>
        })}
        {asignados.length > 0 && (
          <span className={`ficha text-xs ${nDom + nSol === asignados.length ? 'text-verde' : enPool === asignados.length ? 'text-hueso' : 'text-ambar'}`}>
            <Star size={12} aria-hidden />
            {resumenComfort || `${enPool}/${asignados.length} pool`}
          </span>
        )}
        {metaMatch && (
          <span className="ficha border-verde/40 text-xs text-verde" title="Esta composición coincide exactamente con el meta profesional de VLR.gg">
            <Sparkles size={12} aria-hidden />
            Meta VLR{metaMatch.uso !== null ? ` · ${metaMatch.uso}% pick` : ''}
            {metaMatch.winrate !== null ? ` · ${metaMatch.winrate}% WR` : ''}
          </span>
        )}
      </div>
      {roles.length === 5 && (faltan.length
        ? <p className="flex items-center gap-1.5 text-ambar"><TriangleAlert size={15} aria-hidden />Falta {faltan.join(' y ').toLowerCase()}</p>
        : <p className="flex items-center gap-1.5 text-verde"><Check size={15} aria-hidden />Todos los roles cubiertos</p>)}
    </div>
  )
}

/**
 * Constructor visual de composiciones inspirado en el Agent Select de Valorant.
 * Permite montar los 5 huecos en 5 clics, filtrar por rol y asignar jugadores viendo su Main Pool.
 */
export function FormCompo({
  mapa,
  compo,
  presetInicial,
  cerrar,
}: {
  mapa: Mapa
  compo?: Composicion
  presetInicial?: PresetCompoMeta
  cerrar: () => void
}) {
  const { db, crear, editar, avisar } = useStore()
  const [nombre, setNombre] = useState(compo?.nombre ?? presetInicial?.nombre ?? '')
  const [notas, setNotas] = useState(compo?.notas ?? '')
  const [huecos, setHuecos] = useState<Hueco[]>(() =>
    Array.from({ length: 5 }, (_, i) =>
      compo?.huecos[i] ?? { agente: presetInicial?.agentes[i] ?? null, perfil_id: null },
    ),
  )
  const [activo, setActivo] = useState<number>(() => {
    if (presetInicial) return 0
    const vacio = (compo?.huecos ?? []).findIndex((h) => !h.agente)
    return vacio >= 0 ? vacio : 0
  })
  const [rolFiltro, setRolFiltro] = useState<FiltroRol>('Todos')

  const jugadorActivo = db.perfiles.find((p) => p.id === huecos[activo]?.perfil_id)

  const agentesVisibles = useMemo(() => {
    const lista = rolFiltro === 'Todos' ? db.agentes : db.agentes.filter((a) => a.rol === rolFiltro)
    return [...lista].sort((a, b) => ROLES.indexOf(a.rol) - ROLES.indexOf(b.rol) || a.nombre.localeCompare(b.nombre))
  }, [db.agentes, rolFiltro])

  const actualizarHueco = (i: number, cambios: Partial<Hueco>) => {
    setHuecos((prev) => prev.map((h, idx) => (idx === i ? { ...h, ...cambios } : h)))
  }

  const elegirAgente = (nombreAgente: string) => {
    const yaPuesto = huecos.findIndex((h) => h.agente === nombreAgente)
    if (yaPuesto !== -1) {
      actualizarHueco(yaPuesto, { agente: null })
      setActivo(yaPuesto)
      return
    }
    const siguiente = huecos.map((h, idx) => (idx === activo ? { ...h, agente: nombreAgente } : h))
    setHuecos(siguiente)
    const proximoVacio = siguiente.findIndex((h, idx) => idx > activo && !h.agente)
    const primerVacio = siguiente.findIndex((h) => !h.agente)
    if (proximoVacio !== -1) setActivo(proximoVacio)
    else if (primerVacio !== -1) setActivo(primerVacio)
  }

  const aplicarPreset = (preset: PresetCompoMeta) => {
    setHuecos(Array.from({ length: 5 }, (_, i) => ({ agente: preset.agentes[i] ?? null, perfil_id: null })))
    if (!nombre.trim()) setNombre(preset.nombre)
    setActivo(0)
    avisar('Preset cargado. Asigna un jugador a cada agente o pulsa «Sugerir jugadores».')
  }

  const sugerirJugadores = () => {
    const agentesElegidos = huecos.map((h) => h.agente).filter((a): a is string => Boolean(a))
    if (!agentesElegidos.length) {
      avisar('Elige primero algún agente o un preset.', true)
      return
    }
    const sugeridos = sugerirJugadoresParaCompo(agentesElegidos, db.agentes, db.perfiles)
    setHuecos(sugeridos)
    avisar('Jugadores sugeridos según su Main Pool y rol')
  }

  return (
    <Modal titulo={compo ? 'Editar composición' : `Nueva composición para ${mapa.nombre}`} cerrar={cerrar} grande>
      <Formulario cerrar={cerrar} boton="Guardar composición" guardar={async () => {
        if (huecos.some((h) => !h.agente)) { avisar('Elige los cinco agentes.', true); return false }
        const datos = { nombre: nombre.trim(), notas: notas.trim(), huecos }
        const ok = compo
          ? await editar('composiciones', compo.id, datos)
          : await crear('composiciones', { id: uid(), mapa_id: mapa.id, creado: new Date().toISOString(), ...datos })
        if (ok) avisar('Composición guardada')
        return ok
      }}>
        <PresetsMetaCompo mapa={mapa} inicialAbierto={!compo && !presetInicial} alElegir={aplicarPreset} />

        <Campo nombre="Nombre de la composición">
          <input className="campo" required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Doble iniciador, Default Haven…" />
        </Campo>

        {/* Barra táctica de los 5 huecos */}
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">Quinteto <span className="font-normal text-gris">(pulsa un hueco y elige agente abajo)</span></span>
            <div className="flex items-center gap-3">
              {huecos.some((h) => h.agente) && db.perfiles.length > 0 && (
                <button
                  type="button"
                  onClick={sugerirJugadores}
                  className="inline-flex items-center gap-1 text-xs font-medium text-verde underline underline-offset-4 hover:text-hueso"
                >
                  <Users size={13} aria-hidden />Sugerir jugadores
                </button>
              )}
              <span className="text-xs text-gris">{huecos.filter((h) => h.agente).length}/5 agentes</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {huecos.map((h, i) => {
              const esActivo = activo === i
              const rol = db.agentes.find((a) => a.nombre === h.agente)?.rol
              const jug = db.perfiles.find((p) => p.id === h.perfil_id)
              const tier = jug && h.agente ? tierDeAgente(jug, h.agente) : null
              const defTier = tier ? MAPA_TIERS[tier] : null
              const bordeEstado = !h.agente ? 'border-linea' : !jug ? 'border-hueso/50' : defTier ? defTier.bordeTope : 'border-rojo/70'

              return (
                <div
                  key={i}
                  onClick={() => setActivo(i)}
                  className={`grid cursor-pointer content-between gap-2 border-t-4 bg-fondo p-2.5 transition-colors ${bordeEstado} ${
                    esActivo ? 'ring-2 ring-rojo' : 'hover:bg-alza/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    {h.agente ? (
                      <div className="flex min-w-0 items-center gap-2">
                        <FotoAgente nombre={h.agente} tamano="md" />
                        <div className="min-w-0">
                          <p className="truncate font-titulo text-2xl leading-none font-semibold">{h.agente}</p>
                          <p className="truncate text-[11px] text-gris">{rol}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-h-11 items-center gap-2 text-gris">
                        <span className="grid size-11 shrink-0 place-items-center border border-dashed border-linea font-titulo text-xl">{i + 1}</span>
                        <span className="text-xs leading-tight">{esActivo ? 'Elige abajo' : 'Vacío'}</span>
                      </div>
                    )}
                    {h.agente && (
                      <button
                        type="button"
                        aria-label={`Quitar ${h.agente}`}
                        onClick={(e) => { e.stopPropagation(); actualizarHueco(i, { agente: null }); setActivo(i) }}
                        className="p-0.5 text-gris hover:text-rojo"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <select
                      className="w-full border border-linea bg-carta px-2 py-1.5 text-xs text-hueso focus:outline-2 focus:outline-hueso"
                      aria-label={`Jugador del hueco ${i + 1}`}
                      value={jug?.id ?? ''}
                      onChange={(e) => actualizarHueco(i, { perfil_id: e.target.value || null })}
                    >
                      <option value="">Sin asignar</option>
                      {db.perfiles
                        .filter((p) => p.id === h.perfil_id || !huecos.some((x) => x.perfil_id === p.id))
                        .map((p) => {
                          const tOpt = h.agente ? tierDeAgente(p, h.agente) : null
                          return (
                            <option key={p.id} value={p.id}>
                              {p.nombre}{tOpt ? ` · ${MAPA_TIERS[tOpt].corto}` : ''}
                            </option>
                          )
                        })}
                    </select>
                    {jug && h.agente && (
                      <p className={`mt-1 flex items-center gap-1 text-[11px] ${defTier ? defTier.texto : 'text-rojo'}`}>
                        {defTier ? <><Star size={11} aria-hidden />{defTier.nombre}</> : 'Fuera de pool'}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Selector visual de agentes */}
        <div className="grid gap-3 border border-linea bg-fondo/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Pestanas
              nombre="Filtrar agentes por rol"
              valor={rolFiltro}
              cambiar={setRolFiltro}
              opciones={['Todos', ...ROLES] as const}
            />
            {jugadorActivo && (
              <span className="flex items-center gap-1 text-xs text-verde">
                <Star size={12} aria-hidden />Main Pool de {jugadorActivo.nombre}
              </span>
            )}
          </div>

          <div className="grid max-h-60 grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-5 md:grid-cols-6">
            {agentesVisibles.map((a) => {
              const elegido = huecos.some((h) => h.agente === a.nombre)
              const esMainDelActivo = !!jugadorActivo && jugadorActivo.agentes.includes(a.nombre)
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={elegido}
                  onClick={() => elegirAgente(a.nombre)}
                  className={`relative flex flex-col items-center gap-1 border p-2 text-center transition-colors ${
                    elegido
                      ? 'border-rojo bg-rojo/15 text-hueso'
                      : 'border-linea/60 bg-carta hover:border-hueso/60 hover:bg-alza'
                  }`}
                >
                  {elegido && (
                    <span className="absolute top-1 right-1 bg-rojo p-0.5 text-fondo" aria-hidden>
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                  {!elegido && esMainDelActivo && (
                    <span className="absolute top-1 right-1 text-verde" title={`En el Main Pool de ${jugadorActivo.nombre}`}>
                      <Star size={11} fill="currentColor" aria-hidden />
                    </span>
                  )}
                  <FotoAgente nombre={a.nombre} tamano="md" />
                  <span className="w-full truncate text-xs font-semibold leading-tight">{a.nombre}</span>
                  <span className="flex items-center gap-0.5 text-[10px] text-gris">
                    <IconoRol rol={a.rol} size={10} />{a.rol}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <Balance huecos={huecos} mapaNombre={mapa.nombre} />

        <Campo nombre="Notas">
          <textarea className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Quién ancla, quién entra, combos de utilidad…" />
        </Campo>
      </Formulario>
    </Modal>
  )
}
