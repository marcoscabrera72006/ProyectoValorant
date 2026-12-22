import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FormMapa } from '../components/FormMapa'
import { BannerMapa } from '../components/MediaValorant'
import { Cabecera, Interruptor } from '../components/ui'
import { useStore } from '../lib/store'
import { media, num } from '../lib/util'
import type { Mapa } from '../types'

export default function Mapas() {
  const { db, yo, editar } = useStore()
  const [nuevo, setNuevo] = useState(false)
  const grupo = (titulo: string, mapas: Mapa[]) => (
    <section className="mb-10">
      <h2 className="mb-3 text-3xl">{titulo} <span className="text-gris">({mapas.length})</span></h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {mapas.map((m) => {
          const votos = db.puntuaciones.filter((p) => p.mapa_id === m.id)
          const med = media(votos.map((v) => v.nota))
          const mia = votos.find((v) => v.perfil_id === yo!.id)
          const comps = db.composiciones.filter((c) => c.mapa_id === m.id).length
          const tacs = db.tacticas.filter((t) => t.mapa_id === m.id).length
          return (
            <li key={m.id} className="group flex flex-col overflow-hidden bg-carta">
              <Link to={`/mapas/${m.id}`} className="flex flex-1 flex-col hover:bg-alza/40">
                <BannerMapa nombre={m.nombre}>
                  <span className="pt-1 font-titulo text-4xl leading-none font-semibold [text-shadow:0_2px_12px_var(--color-fondo)]">{m.nombre}</span>
                  <span className="text-right">
                    <span className={`block pt-1 font-titulo text-4xl leading-none font-semibold [text-shadow:0_2px_12px_var(--color-fondo)] ${med === null ? 'text-gris' : ''}`}>{med === null ? '–' : num(med)}</span>
                    <span className="text-xs text-gris">{med === null ? 'sin votos' : mia ? `la tuya: ${mia.nota}` : 'falta tu nota'}</span>
                  </span>
                </BannerMapa>
                <span className="grid flex-1 content-start gap-2 px-5 pt-3 pb-4">
                  <span className="text-sm text-gris">{m.descripcion}</span>
                  <span className="text-sm">{comps === 1 ? '1 composición' : `${comps} composiciones`} y {tacs === 1 ? '1 táctica' : `${tacs} tácticas`}</span>
                </span>
              </Link>
              <div className="border-t border-linea px-5 py-1.5">
                <Interruptor activo={m.en_rotacion} cambiar={(en_rotacion) => void editar('mapas', m.id, { en_rotacion })}>En rotación<span className="sr-only"> ({m.nombre})</span></Interruptor>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
  const orden = [...db.mapas].sort((a, b) => a.nombre.localeCompare(b.nombre))
  return (
    <>
      <Cabecera titulo="Mapas" texto="Puntúa, monta composiciones y repasa tácticas. Cuando Riot cambie la rotación, mueve el interruptor.">
        <button className="btn-rojo" onClick={() => setNuevo(true)}><Plus size={17} />Añadir mapa</button>
      </Cabecera>
      {grupo('En rotación competitiva', orden.filter((m) => m.en_rotacion))}
      {grupo('Fuera de rotación', orden.filter((m) => !m.en_rotacion))}
      {nuevo && <FormMapa cerrar={() => setNuevo(false)} />}
    </>
  )
}
