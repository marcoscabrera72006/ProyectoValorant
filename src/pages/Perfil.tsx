import { useState } from 'react'
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { FilaPartida } from '../components/FilaPartida'
import { FormPerfil } from '../components/FormPerfil'
import { FotoAgente } from '../components/MediaValorant'
import { InventarioPremios, PremiosPorReclamar } from '../components/Premios'
import { DatosSensibilidad } from '../components/Sensibilidad'
import { Modal, Vacio } from '../components/ui'
import { VitrinaAgente } from '../components/VitrinaAgente'
import { agentesPorTier, TIERS_AGENTE } from '../lib/agentPool'
import { combinarRangoTracker } from '../lib/rangos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { agentePrincipal, agentesJugados, resumenJugador } from '../lib/vitrina'
import type { Perfil as Jugador } from '../types'

const ULTIMAS = 5

function Pool({ perfil }: { perfil: Jugador }) {
  const { db } = useStore()
  const jugados = agentesJugados(db, perfil.id)
  const principal = agentePrincipal(db, perfil)?.nombre
  const porTier = agentesPorTier(perfil)
  const enPool = new Set([...porTier.dominado, ...porTier.solido, ...porTier.aprendiendo])
  const soloPartidas = jugados.map((j) => j.agente).filter((a) => !enPool.has(a))
  const hayAlguno = enPool.size > 0 || soloPartidas.length > 0

  const tarjetaAgente = (a: string, bordeClase: string) => {
    const n = jugados.find((j) => j.agente === a)?.partidas ?? 0
    return (
      <li key={a} className={`flex items-center gap-3 border-l-4 bg-fondo p-2 ${a === principal ? 'border-rojo' : bordeClase}`}>
        <FotoAgente nombre={a} tamano="md" />
        <span className="min-w-0">
          <b className="block truncate font-semibold">{a}</b>
          <span className="text-xs text-gris">{n === 0 ? 'Sin partidas' : n === 1 ? '1 partida' : `${n} partidas`}</span>
        </span>
      </li>
    )
  }

  return (
    <section className="carta grid content-start gap-4">
      <h2 className="text-3xl">Agent Pool</h2>
      {hayAlguno ? (
        <div className="grid gap-4">
          {TIERS_AGENTE.map((t) => {
            const lista = porTier[t.id]
            if (!lista.length) return null
            return (
              <div key={t.id} className="grid gap-1.5">
                <p className={`text-xs font-semibold tracking-wider uppercase ${t.texto}`}>
                  {t.plural} <span className="text-gris">({lista.length})</span>
                </p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {lista.map((a) => tarjetaAgente(a, t.bordeTope))}
                </ul>
              </div>
            )
          })}
          {soloPartidas.length > 0 && (
            <div className="grid gap-1.5">
              <p className="text-xs font-semibold tracking-wider text-gris uppercase">Jugados fuera del pool</p>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {soloPartidas.map((a) => tarjetaAgente(a, 'border-transparent'))}
              </ul>
            </div>
          )}
        </div>
      ) : <p className="text-gris">Todavía no ha elegido agentes.</p>}
    </section>
  )
}

function UltimasPartidas({ perfil }: { perfil: Jugador }) {
  const { db } = useStore()
  const [abierta, setAbierta] = useState<string | null>(null)
  const { jugadas } = resumenJugador(db, perfil.id)
  return (
    <section className="grid content-start gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-3xl">Últimas partidas</h2>
        <Link to="/partidas" className="text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver todas</Link>
      </div>
      {jugadas.length ? (
        <ul className="grid gap-2.5">
          {jugadas.slice(0, ULTIMAS).map(({ partida }) => {
            const stats = db.partida_stats.filter((s) => s.partida_id === partida.id).sort((a, b) => b.k - a.k)
            return (
              <FilaPartida
                key={partida.id}
                partida={partida}
                stats={stats}
                abierta={abierta === partida.id}
                alAlternar={() => setAbierta(abierta === partida.id ? null : partida.id)}
              />
            )
          })}
        </ul>
      ) : <p className="carta text-gris">Cuando alguien apunte o importe sus partidas en <Link to="/partidas" className="underline underline-offset-4 hover:text-hueso">Partidas</Link>, saldrán aquí.</p>}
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
        <section className="carta grid content-center" aria-label="Sensibilidad"><DatosSensibilidad perfil={perfil} /></section>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[0.9fr_1.4fr]">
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
