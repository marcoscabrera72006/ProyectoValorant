import { useState } from 'react'
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { FormPerfil } from '../components/FormPerfil'
import { InsigniaNivel } from '../components/InsigniaNivel'
import { Marcador } from '../components/Marcador'
import { FotoAgente } from '../components/MediaValorant'
import { InventarioPremios, PremiosPorReclamar } from '../components/Premios'
import { DatosSensibilidad } from '../components/Sensibilidad'
import { Modal, Vacio } from '../components/ui'
import { VitrinaAgente } from '../components/VitrinaAgente'
import { progresoDe } from '../lib/progreso'
import { combinarRangoTracker } from '../lib/rangos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta } from '../lib/util'
import { agentePrincipal, agentesJugados, resumenJugador } from '../lib/vitrina'
import type { Perfil as Jugador } from '../types'

const ULTIMAS = 5

function Pool({ perfil }: { perfil: Jugador }) {
  const { db } = useStore()
  const jugados = agentesJugados(db, perfil.id)
  const principal = agentePrincipal(db, perfil)?.nombre
  // Los que juega sin tenerlos apuntados también cuentan: es su pool de verdad.
  const agentes = [...new Set([...perfil.agentes, ...jugados.map((j) => j.agente)])]
  return (
    <section className="carta grid content-start gap-4">
      <h2 className="text-3xl">Main Pool</h2>
      {agentes.length ? (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {agentes.map((a) => {
            const n = jugados.find((j) => j.agente === a)?.partidas ?? 0
            return (
              <li key={a} className={`flex items-center gap-3 border-l-4 bg-fondo p-2 ${a === principal ? 'border-rojo' : 'border-transparent'}`}>
                <FotoAgente nombre={a} tamano="md" />
                <span className="min-w-0">
                  <b className="block truncate font-semibold">{a}</b>
                  <span className="text-sm text-gris">{n === 0 ? 'Sin partidas apuntadas' : n === 1 ? '1 partida' : `${n} partidas`}</span>
                </span>
              </li>
            )
          })}
        </ul>
      ) : <p className="text-gris">Todavía no ha elegido agentes.</p>}
    </section>
  )
}

function UltimasPartidas({ perfil }: { perfil: Jugador }) {
  const { db } = useStore()
  const { jugadas } = resumenJugador(db, perfil.id)
  return (
    <section className="carta grid content-start gap-4">
      <h2 className="text-3xl">Últimas partidas</h2>
      {jugadas.length ? (
        <ul className="divide-y divide-linea">
          {jugadas.slice(0, ULTIMAS).map(({ stat, partida }) => (
            <li key={stat.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              <Marcador p={partida} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{partida.rival}</p>
                <p className="text-sm text-gris">{[stat.agente, db.mapas.find((m) => m.id === partida.mapa_id)?.nombre, fechaCorta(partida.fecha)].filter(Boolean).join(', ')}</p>
              </div>
              <p className="shrink-0 pt-1 font-titulo text-2xl leading-none font-semibold tabular-nums"><span className="sr-only">Bajas, muertes y asistencias: </span>{stat.k}/{stat.d}/{stat.a}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-gris">Cuando alguien apunte su K/D/A en <Link to="/partidas" className="underline underline-offset-4 hover:text-hueso">Partidas</Link>, saldrá aquí.</p>}
    </section>
  )
}

export default function Perfil() {
  const { id } = useParams()
  const { db, yo, editar, avisar } = useStore()
  const [editando, setEditando] = useState(false)
  const [refrescando, setRefrescando] = useState(false)
  const perfil = db.perfiles.find((p) => p.id === id)
  const volver = <Link to="/equipo" className="inline-flex min-h-10 items-center gap-2 text-sm text-gris hover:text-hueso"><ArrowLeft size={16} aria-hidden />Equipo</Link>
  if (!perfil) return <>{volver}<Vacio>Ese jugador ya no está en la plantilla.</Vacio></>
  const mio = perfil.id === yo!.id

  const actualizarRango = async () => {
    if (!backend.refrescarRango || !perfil.riot_id.includes('#') || refrescando) return
    setRefrescando(true)
    try {
      const dato = await backend.refrescarRango(perfil.riot_id)
      const cambios = combinarRangoTracker(perfil, dato)
      if (await editar('perfiles', perfil.id, cambios)) {
        avisar(cambios.rango ? `Rango actualizado: ${cambios.rango}${cambios.rr != null ? ` (${cambios.rr} RR)` : ''}` : 'Rango actualizado (Sin clasificar)')
      }
    } catch (e) {
      avisar((e as Error).message, true)
    }
    setRefrescando(false)
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {volver}
        <div className="flex flex-wrap gap-2">
          {backend.refrescarRango && perfil.riot_id.includes('#') && (
            <button className="btn-gris" disabled={refrescando} onClick={() => void actualizarRango()}>
              <RefreshCw size={15} className={refrescando ? 'animate-spin' : ''} />
              {refrescando ? 'Actualizando…' : 'Actualizar rango'}
            </button>
          )}
          <button className={mio ? 'btn-rojo' : 'btn-gris'} onClick={() => setEditando(true)}><Pencil size={16} />{mio ? 'Editar mi perfil' : 'Editar sus datos'}</button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4">
        <VitrinaAgente perfil={perfil} />
        {mio && <PremiosPorReclamar />}
        <InventarioPremios perfil={perfil} />
        <div className="grid gap-4 lg:grid-cols-2">
          <Link to={`/entrenamiento?ver=progreso&jugador=${perfil.id}`} className="carta grid content-center hover:bg-alza" title="Ver su progreso entrenando">
            <InsigniaNivel progreso={progresoDe(db, perfil.id)} />
          </Link>
          <section className="carta grid content-center" aria-label="Sensibilidad"><DatosSensibilidad perfil={perfil} /></section>
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <Pool perfil={perfil} />
          <UltimasPartidas perfil={perfil} />
        </div>
      </div>
      {editando && (
        <Modal titulo={mio ? 'Editar mi perfil' : `Editar a ${perfil.nombre}`} cerrar={() => setEditando(false)}>
          <FormPerfil perfil={perfil} cerrar={() => setEditando(false)} />
        </Modal>
      )}
    </>
  )
}
