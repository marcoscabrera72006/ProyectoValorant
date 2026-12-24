import { MIRILLAS_PRESET } from '../data/mirillasPreset'
import { parseValorantCrosshair } from '../lib/mirilla'
import type { EleccionMirilla } from '../lib/mirillaActiva'
import { useStore } from '../lib/store'
import { VistaMirilla } from './VistaMirilla'

/** «Mirilla activa»: las mías, las del equipo y las de la web. Se cambia al momento, también a media sesión. */
export function SelectorMirilla({ compacto }: { compacto?: boolean }) {
  const { db, yo, activeCrosshair, setActiveCrosshair } = useStore()
  const deEquipo = (mias: boolean): (EleccionMirilla & { texto: string })[] => db.mirillas
    .filter((m) => (m.perfil_id === yo?.id) === mias)
    .map((m) => {
      const autor = db.perfiles.find((p) => p.id === m.perfil_id)?.nombre
      return { ref: `mirilla:${m.id}`, nombre: m.nombre, codigo: m.codigo, texto: mias || !autor ? m.nombre : `${m.nombre} (${autor})` }
    })
  const grupos = [
    { nombre: 'Mis mirillas', opciones: deEquipo(true) },
    { nombre: 'Del equipo', opciones: deEquipo(false) },
    { nombre: 'De la web', opciones: MIRILLAS_PRESET.map((p) => ({ ref: `preset:${p.clave}` as const, nombre: p.nombre, codigo: p.codigo, texto: p.nombre })) },
  ].filter((g) => g.opciones.length)
  const todas = grupos.flatMap((g) => g.opciones)
  // La de un profesional, o una que ya se ha borrado, no está en ninguna lista y aun así es la que se usa.
  const suelta = !todas.some((o) => o.ref === activeCrosshair.ref)

  return (
    <div className="flex min-w-0 items-center gap-3">
      <VistaMirilla codigo={activeCrosshair.codigo} tamano={compacto ? 'mini' : 'normal'} />
      <label className={`grid min-w-0 flex-1 gap-1.5 text-sm font-medium ${compacto ? 'sm:flex sm:items-center sm:gap-2.5' : ''}`}>
        <span className={compacto ? 'sr-only whitespace-nowrap text-gris lg:not-sr-only' : ''}>Mirilla activa</span>
        <select className="campo min-w-0 truncate" value={activeCrosshair.ref} onChange={(e) => {
          const elegida = todas.find((o) => o.ref === e.target.value)
          if (elegida) setActiveCrosshair({ ref: elegida.ref, nombre: elegida.nombre, codigo: elegida.codigo })
        }}>
          {suelta && <optgroup label="En uso"><option value={activeCrosshair.ref}>{activeCrosshair.nombre}</option></optgroup>}
          {grupos.map((g) => (
            <optgroup key={g.nombre} label={g.nombre}>
              {g.opciones.map((o) => {
                const rota = !parseValorantCrosshair(o.codigo).ok
                return <option key={o.ref} value={o.ref} disabled={rota}>{o.texto}{rota ? ': código roto' : ''}</option>
              })}
            </optgroup>
          ))}
        </select>
      </label>
    </div>
  )
}
