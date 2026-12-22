import { useMemo, useState } from 'react'
import { ArrowRight, Check, Crown, Flame, Plus, Sparkles, Swords } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  correlacionCalentarVsRendir,
  ejesRendimiento,
  mapaCalorEntreno,
  preparadorProximoScrim,
} from '../lib/analitica'
import {
  campeonesDeSemana,
  ganadorDuelo,
  retoCooperativoSemanal,
} from '../lib/competicion'
import { formatearMarca } from '../lib/rutinasEntreno'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, fechaLarga, hoy } from '../lib/util'
import type { Duelo } from '../types'
import { ModalCosmeticos } from './CosmeticosPerfil'
import { FormDuelo } from './FormDuelo'
import { MapaCalor, RadarRendimiento } from './GraficasProgreso'
import { Avatar, Borrar, Vacio } from './ui'

function TarjetaDuelo({ duelo }: { duelo: Duelo }) {
  const { db, editar, borrar, avisar } = useStore()
  const [valRet, setValRet] = useState(duelo.valor_retador !== null ? String(duelo.valor_retador) : '')
  const [valRiv, setValRiv] = useState(duelo.valor_rival !== null ? String(duelo.valor_rival) : '')

  const retador = db.perfiles.find((p) => p.id === duelo.retador_id)
  const rival = db.perfiles.find((p) => p.id === duelo.rival_id)
  const ganador = ganadorDuelo(duelo)
  const cerrado = duelo.estado === 'Cerrado'

  const guardarMarca = async (lado: 'retador' | 'rival') => {
    const raw = lado === 'retador' ? valRet : valRiv
    const n = raw.trim() ? Number(raw) : null
    if (n !== null && !Number.isFinite(n)) { avisar('Escribe un número válido.', true); return }
    const cambios = lado === 'retador' ? { valor_retador: n } : { valor_rival: n }
    if (await editar('duelos', duelo.id, cambios)) avisar('Marca del duelo actualizada')
  }

  return (
    <article className={`carta grid gap-3 border-l-4 ${cerrado ? 'border-linea' : 'border-rojo'}`}>
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-gris">
            {cerrado ? 'Cerrado' : `Hasta ${fechaCorta(duelo.fecha_limite)}`} · {duelo.direccion === 'mayor' ? 'Gana marca más alta' : 'Gana menor tiempo'}
          </p>
          <h3 className="text-2xl break-words">{duelo.titulo}</h3>
        </div>
        <Borrar que={`duelo ${duelo.titulo}`} alBorrar={() => borrar('duelos', duelo.id)} />
      </header>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 bg-fondo p-3">
        {/* Retador */}
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <Avatar perfil={retador} />
            <span className={`truncate text-sm font-semibold ${ganador === 'retador' ? 'text-verde' : ''}`}>
              {retador?.nombre ?? 'Jugador'}
            </span>
          </div>
          {!cerrado ? (
            <div className="flex gap-1">
              <input
                type="number"
                step="any"
                className="campo min-h-8! px-2! py-1! text-sm"
                value={valRet}
                onChange={(e) => setValRet(e.target.value)}
                placeholder={duelo.unidad || '—'}
                aria-label={`Marca de ${retador?.nombre ?? 'retador'}`}
              />
              <button type="button" className="btn-gris min-h-8! px-2.5!" onClick={() => void guardarMarca('retador')}>OK</button>
            </div>
          ) : (
            <p className={`font-titulo text-3xl leading-none font-semibold ${ganador === 'retador' ? 'text-verde' : ''}`}>
              {duelo.valor_retador !== null ? formatearMarca(duelo.valor_retador, duelo.unidad) : '—'}
            </p>
          )}
        </div>

        <span className="font-titulo text-2xl font-semibold text-gris">VS</span>

        {/* Rival */}
        <div className="grid gap-1.5">
          <div className="flex items-center justify-end gap-2">
            <span className={`truncate text-sm font-semibold ${ganador === 'rival' ? 'text-verde' : ''}`}>
              {rival?.nombre ?? 'Jugador'}
            </span>
            <Avatar perfil={rival} />
          </div>
          {!cerrado ? (
            <div className="flex gap-1">
              <input
                type="number"
                step="any"
                className="campo min-h-8! px-2! py-1! text-sm"
                value={valRiv}
                onChange={(e) => setValRiv(e.target.value)}
                placeholder={duelo.unidad || '—'}
                aria-label={`Marca de ${rival?.nombre ?? 'rival'}`}
              />
              <button type="button" className="btn-gris min-h-8! px-2.5!" onClick={() => void guardarMarca('rival')}>OK</button>
            </div>
          ) : (
            <p className={`text-right font-titulo text-3xl leading-none font-semibold ${ganador === 'rival' ? 'text-verde' : ''}`}>
              {duelo.valor_rival !== null ? formatearMarca(duelo.valor_rival, duelo.unidad) : '—'}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gris">
        <span>
          {ganador === 'retador' && `Va ganando ${retador?.nombre}`}
          {ganador === 'rival' && `Va ganando ${rival?.nombre}`}
          {ganador === 'empate' && 'Empatados'}
          {ganador === null && 'Faltan marcas por apuntar'}
        </span>
        {!cerrado && (
          <button
            type="button"
            className="btn-gris min-h-8! px-3! text-xs"
            onClick={async () => {
              if (await editar('duelos', duelo.id, { estado: 'Cerrado' })) avisar('Duelo cerrado')
            }}
          >
            <Check size={14} />Cerrar duelo
          </button>
        )}
      </div>
    </article>
  )
}

export function PanelCompeticion() {
  const { db, yo } = useStore()
  const hoyIso = hoy()
  const [quienAnalitica, setQuienAnalitica] = useState(yo!.id)
  const [abriendoDuelo, setAbriendoDuelo] = useState(false)
  const [abriendoCosm, setAbriendoCosm] = useState(false)

  const coronas = useMemo(() => campeonesDeSemana(db, hoyIso), [db, hoyIso])
  const retoCoop = useMemo(() => retoCooperativoSemanal(db, hoyIso), [db, hoyIso])
  const scrimPrep = useMemo(() => preparadorProximoScrim(db, yo!.id), [db, yo])

  const celdasCalor = useMemo(() => mapaCalorEntreno(db, quienAnalitica, hoyIso, 10), [db, quienAnalitica, hoyIso])
  const ejes = useMemo(() => ejesRendimiento(db, quienAnalitica, hoyIso), [db, quienAnalitica, hoyIso])
  const corr = useMemo(() => correlacionCalentarVsRendir(db, quienAnalitica), [db, quienAnalitica])

  const duelosOrdenados = useMemo(
    () => [...db.duelos].sort((a, b) => (a.estado === b.estado ? b.creado.localeCompare(a.creado) : a.estado === 'Activo' ? -1 : 1)),
    [db.duelos],
  )

  const faltaSqlDuelos = backend.pendientes.has('duelos')

  return (
    <div className="grid gap-8">
      {/* 1. Preparador automático del próximo Scrim */}
      {scrimPrep && (
        <section className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-rojo bg-carta p-5">
          <div className="grid gap-1">
            <p className="text-xs font-semibold tracking-wider text-rojo uppercase">Preparación del próximo Scrim</p>
            <h2 className="text-3xl">
              {scrimPrep.evento.titulo}
              {scrimPrep.mapa ? ` · ${scrimPrep.mapa.nombre}` : ''}
            </h2>
            <p className="text-sm text-gris">
              {fechaLarga(scrimPrep.evento.fecha)} a las {scrimPrep.evento.hora}
              {scrimPrep.mapa && ` · ${scrimPrep.tacticasPendientes === 0 ? 'Todas las tácticas dominadas' : `Te faltan ${scrimPrep.tacticasPendientes} de ${scrimPrep.tacticasTotales} tácticas`}`}
              {` · ${scrimPrep.objetivosScrim.length} ${scrimPrep.objetivosScrim.length === 1 ? 'objetivo' : 'objetivos'} de Scrim activos`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {scrimPrep.mapa && (
              <Link to={`/mapas/${scrimPrep.mapa.id}`} className="btn-gris">
                Repasar {scrimPrep.mapa.nombre} <ArrowRight size={15} />
              </Link>
            )}
            <Link to="/entrenamiento?ver=objetivos" className="btn-rojo">
              Ver objetivos <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      )}

      {/* 2. Campeones de la semana + Cosméticos + Meta cooperativa */}
      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 text-3xl">
              <Crown size={22} className="text-ambar" aria-hidden />
              Campeones de la semana
            </h2>
            <p className="text-sm text-gris">Las coronas se actualizan solas y desbloquean títulos brillantes, marcos y chapas.</p>
          </div>
          <button className="btn-rojo" onClick={() => setAbriendoCosm(true)}>
            <Sparkles size={16} />Personalizar mi perfil
          </button>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {coronas.map((c) => (
            <li key={c.id} className="carta grid gap-3 border-t-2 border-ambar/70">
              <div>
                <p className="text-xs font-semibold tracking-wider text-ambar uppercase">{c.nombre}</p>
                <p className="text-xs text-gris">{c.descripcion}</p>
              </div>
              {c.ganador ? (
                <div className="flex items-center gap-3">
                  <Avatar perfil={c.ganador} />
                  <div className="min-w-0">
                    <p className="truncate font-titulo text-2xl leading-none font-semibold">{c.ganador.nombre}</p>
                    <p className="truncate text-xs text-gris">{c.dato}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gris">Trono vacante esta semana</p>
              )}
            </li>
          ))}
        </ul>

        {/* Meta cooperativa semanal */}
        <div className="carta grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold">{retoCoop.titulo}</span>
            <span className={`font-titulo text-2xl leading-none font-semibold tabular-nums ${retoCoop.completado ? 'text-verde' : ''}`}>
              {retoCoop.actual} / {retoCoop.meta}
            </span>
          </div>
          <div className="h-2.5 bg-fondo">
            <div className={`h-full transition-all ${retoCoop.completado ? 'bg-verde' : 'bg-rojo'}`} style={{ width: `${retoCoop.porcentaje}%` }} />
          </div>
        </div>
      </section>

      {/* 3. Duelos 1v1 («Te pico») */}
      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 text-3xl">
              <Swords size={22} className="text-rojo" aria-hidden />
              Duelos 1v1
            </h2>
            <p className="text-sm text-gris">Retos directos entre compañeros con fecha límite.</p>
          </div>
          {db.perfiles.length > 1 && (
            <button className="btn-gris" onClick={() => setAbriendoDuelo(true)}>
              <Plus size={16} />Retar a un compi
            </button>
          )}
        </div>

        {faltaSqlDuelos && (
          <p className="border-l-4 border-ambar bg-carta px-4 py-3 text-sm text-gris">
            Falta aplicar la tabla <code className="text-hueso">duelos</code> de <code className="text-hueso">supabase/schema.sql</code> en Supabase.
          </p>
        )}

        {!duelosOrdenados.length ? (
          <Vacio accion={db.perfiles.length > 1 ? <button className="btn-rojo" onClick={() => setAbriendoDuelo(true)}><Swords size={16} />Lanzar primer duelo</button> : undefined}>
            Todavía no hay ningún pique activo. Reta a alguien en bots, Deathmatch o HS %.
          </Vacio>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {duelosOrdenados.map((d) => <TarjetaDuelo key={d.id} duelo={d} />)}
          </div>
        )}
      </section>

      {/* 4. Analítica personal: Mapa de calor + Radar 4 ejes + Calentar vs. En frío */}
      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl">Analítica y progreso</h2>
            <p className="text-sm text-gris">Constancia visual, balance por áreas e impacto de calentar antes de jugar.</p>
          </div>
          <select className="campo w-auto!" aria-label="Jugador de la analítica" value={quienAnalitica} onChange={(e) => setQuienAnalitica(e.target.value)}>
            {db.perfiles.map((p) => (
              <option key={p.id} value={p.id}>{p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre}</option>
            ))}
          </select>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="carta grid gap-4">
            <h3 className="text-2xl">Balance de rendimiento</h3>
            <RadarRendimiento ejes={ejes} />
          </div>

          <div className="grid gap-6">
            <div className="carta grid gap-3">
              <h3 className="text-2xl">Mapa de constancia</h3>
              <MapaCalor celdas={celdasCalor} />
            </div>

            <div className="carta grid gap-3">
              <h3 className="inline-flex items-center gap-2 text-2xl">
                <Flame size={18} className="text-verde" aria-hidden />
                Calentar vs. entrar en frío
              </h3>
              <div className="grid grid-cols-2 gap-3 bg-fondo p-3 tabular-nums">
                <div>
                  <span className="block text-xs text-gris">Días calentando</span>
                  <span className="font-titulo text-4xl leading-none font-semibold text-verde">
                    {corr.winrateCaliente !== null ? `${corr.winrateCaliente} %` : '—'}
                  </span>
                  <span className="mt-1 block text-xs text-gris">
                    {corr.partidasCaliente ? `${corr.partidasCaliente} partidas` : 'Sin partidas'}
                    {corr.objetivosCalientePct !== null ? ` · ${corr.objetivosCalientePct} % obj.` : ''}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-gris">Días en frío</span>
                  <span className="font-titulo text-4xl leading-none font-semibold text-gris">
                    {corr.winrateFrio !== null ? `${corr.winrateFrio} %` : '—'}
                  </span>
                  <span className="mt-1 block text-xs text-gris">
                    {corr.partidasFrio ? `${corr.partidasFrio} partidas` : 'Sin partidas'}
                    {corr.objetivosFrioPct !== null ? ` · ${corr.objetivosFrioPct} % obj.` : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {abriendoDuelo && <FormDuelo cerrar={() => setAbriendoDuelo(false)} />}
      {abriendoCosm && <ModalCosmeticos perfil={yo!} cerrar={() => setAbriendoCosm(false)} />}
    </div>
  )
}
