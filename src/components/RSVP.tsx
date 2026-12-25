import { Check, CircleHelp, Copy, X } from 'lucide-react'
import type { Evento } from '../types'
import { ASISTENCIAS } from '../data/juego'
import { useStore } from '../lib/store'
import { copiar, fechaLarga, uid } from '../lib/util'
import { cuentaNombres } from './ui'

const ICONO = { Voy: Check, 'En duda': CircleHelp, 'No puedo': X }
const COLOR = { Voy: 'bg-verde', 'En duda': 'bg-ambar', 'No puedo': 'bg-rojo' }

export function RSVPBotones({ evento, detalle }: { evento: Evento; detalle?: boolean }) {
  const { db, yo, guardar, borrar, avisar } = useStore()
  const lista = db.asistencias.filter((a) => a.evento_id === evento.id)
  const mia = lista.find((a) => a.perfil_id === yo!.id)
  const van = lista.filter((a) => a.estado === 'Voy').length
  const sin = db.perfiles.filter((p) => !lista.some((a) => a.perfil_id === p.id))

  const copiarDiscord = async () => {
    const mapa = db.mapas.find((m) => m.id === evento.mapa_id)?.nombre
    const cabecera = `**${evento.titulo}** · ${fechaLarga(evento.fecha)} a las ${evento.hora}${mapa ? ` · ${mapa}` : ''}`
    const nombresDe = (est: (typeof ASISTENCIAS)[number]) =>
      cuentaNombres(lista.filter((a) => a.estado === est).map((a) => a.perfil_id), db.perfiles)
    const lineas = [
      cabecera,
      evento.foco ? `Foco: ${evento.foco}` : '',
      `✅ Voy (${van}/${db.perfiles.length}): ${nombresDe('Voy') || 'nadie aún'}`,
      nombresDe('En duda') ? `❓ En duda: ${nombresDe('En duda')}` : '',
      nombresDe('No puedo') ? `❌ No puede: ${nombresDe('No puedo')}` : '',
      sin.length ? `⏳ Sin contestar: ${sin.map((p) => p.nombre).join(', ')}` : '',
    ].filter(Boolean)
    if (await copiar(lineas.join('\n'))) avisar('Convocatoria copiada para Discord')
    else avisar('No se pudo copiar al portapapeles', true)
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex gap-1.5" role="group" aria-label="¿Vienes?">
          {ASISTENCIAS.map((estado) => {
            const I = ICONO[estado]
            const si = mia?.estado === estado
            return (
              <button key={estado} type="button" aria-pressed={si}
                onClick={() => si ? borrar('asistencias', mia!.id)
                  : guardar('asistencias', { id: uid(), evento_id: evento.id, perfil_id: yo!.id, estado }, ['evento_id', 'perfil_id'])}
                className={`btn px-3 ${si ? `${COLOR[estado]} text-fondo` : 'bg-alza hover:bg-linea'}`}>
                <I size={16} aria-hidden />{estado}
              </button>
            )
          })}
        </div>
        <p className="tabular-nums"><b className="text-lg">{van}/{db.perfiles.length}</b> <span className="text-gris">confirmados</span></p>
        <button
          type="button"
          className="btn-gris btn-sm"
          onClick={() => void copiarDiscord()}
          title="Copiar resumen de asistencia listo para pegar en Discord"
        >
          <Copy size={13} aria-hidden />Discord
        </button>
      </div>
      {detalle && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
          {ASISTENCIAS.map((e) => {
            const n = cuentaNombres(lista.filter((a) => a.estado === e).map((a) => a.perfil_id), db.perfiles)
            return n && <div key={e} className="contents"><dt className="text-gris">{e}</dt><dd>{n}</dd></div>
          })}
          {sin.length > 0 && <><dt className="text-gris">Sin contestar</dt><dd>{sin.map((p) => p.nombre).join(', ')}</dd></>}
        </dl>
      )}
    </div>
  )
}
