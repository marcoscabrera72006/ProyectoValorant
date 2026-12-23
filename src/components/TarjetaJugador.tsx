import { useState, type CSSProperties } from 'react'
import { Pencil, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Perfil } from '../types'
import { progresoDe } from '../lib/progreso'
import { ajustaPico, auraDePerfil } from '../lib/rangos'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { InsigniaNivel } from './InsigniaNivel'
import { InsigniaRango } from './InsigniaRango'
import { FotoAgente } from './MediaValorant'
import { DatosSensibilidad } from './Sensibilidad'
import { Avatar, Borrar, Rolito } from './ui'

/** Solo aparece si hay una API de rangos conectada y el jugador tiene Riot ID. */
function RefrescarRango({ perfil }: { perfil: Perfil }) {
  const { editar, avisar } = useStore()
  const [ocupado, setOcupado] = useState(false)
  const pedir = backend.refrescarRango
  if (!pedir || !perfil.riot_id) return null
  return (
    <button className="btn-icono relative z-10 -my-2" disabled={ocupado} aria-label={`Actualizar el rango de ${perfil.nombre}`} title="Actualizar el rango"
      onClick={async () => {
        setOcupado(true)
        try {
          const { rango, rr, rango_pico } = await pedir(perfil.riot_id)
          // Si la API no sabe el pico, se conserva el que hubiera puesto el jugador.
          const pico = ajustaPico(rango_pico ?? perfil.rango_pico ?? '', rango ?? '')
          if (await editar('perfiles', perfil.id, { rango: rango ?? null, rr: rr ?? null, rango_pico: pico || null })) avisar(`Rango de ${perfil.nombre} actualizado`)
        } catch (e) { avisar((e as Error).message, true) }
        setOcupado(false)
      }}>
      <RefreshCw size={15} className={ocupado ? 'animate-spin' : ''} />
    </button>
  )
}

export function TarjetaJugador({ perfil: p, alEditar }: { perfil: Perfil; alEditar: () => void }) {
  const { db, yo, borrar } = useStore()
  const aura = p.brillo_rango ? auraDePerfil(p) : null
  const estiloAura = aura ? ({ '--aura': aura.cssVar } as CSSProperties) : undefined

  return (
    <li
      style={estiloAura}
      className={`carta relative grid grid-cols-1 content-start gap-4 overflow-hidden hover:bg-alza/60 ${aura ? 'aura-rango' : ''}`}
    >
      <div className="flex items-start gap-3">
        <Avatar perfil={p} grande />
        <div className="min-w-0 flex-1">
          {/* El enlace ocupa toda la tarjeta; los botones van por encima (z-10). */}
          <h2 className="truncate pt-0.5 text-3xl">
            <Link to={`/equipo/${p.id}`} className="after:absolute after:inset-0 hover:underline">{p.nombre}</Link>
          </h2>
          <p className="truncate text-sm text-gris">{p.riot_id || 'Sin Riot ID'}</p>
        </div>
        <div className="relative z-10 -mt-2 -mr-2 flex">
          <button className="btn-icono" aria-label={`Editar a ${p.nombre}`} onClick={alEditar}><Pencil size={17} /></button>
          {p.id !== yo!.id && <Borrar que={`a ${p.nombre}`} alBorrar={() => borrar('perfiles', p.id)} />}
        </div>
      </div>
      <div className="grid gap-2.5">
        <p className="flex flex-wrap gap-x-4">
          <span className="font-semibold"><Rolito rol={p.rol_principal} /></span>
          {p.rol_secundario && <span className="text-gris"><Rolito rol={p.rol_secundario} /></span>}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <InsigniaRango rango={p.rango} rr={p.rr} />
          {p.rango_pico && <span className="text-[13px] text-gris">Pico: {p.rango_pico}</span>}
          <RefrescarRango perfil={p} />
        </div>
      </div>
      <DatosSensibilidad perfil={p} />
      {p.agentes.length ? <div className="flex flex-wrap gap-1.5">{p.agentes.map((a) => <span key={a} className="ficha pl-1"><FotoAgente nombre={a} tamano="xs" />{a}</span>)}</div>
        : <p className="text-sm text-gris">Todavía no ha elegido su Main Pool.</p>}
      <Link to={`/entrenamiento?ver=progreso&jugador=${p.id}`} className="relative z-10 bg-fondo px-3 py-2.5 hover:bg-alza" title="Ver su progreso entrenando">
        <InsigniaNivel progreso={progresoDe(db, p.id)} />
      </Link>
    </li>
  )
}
