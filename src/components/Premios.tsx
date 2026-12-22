import { useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PREMIOS, TIPOS_PREMIO, type ClavePremio } from '../data/premios'
import { equipado, inventario, nombreSemana, porReclamar, type EnInventario } from '../lib/semanaAim'
import { useStore } from '../lib/store'
import type { Perfil } from '../types'
import { MuestraPremio } from './Premio'

/** Mis premios de semanas cerradas que aún no he recogido. No ocupa nada si no hay. */
export function PremiosPorReclamar() {
  const { db, yo, editar, avisar } = useStore()
  const [ocupado, setOcupado] = useState(false)
  const pendientes = porReclamar(db, yo!.id)
  if (!pendientes.length) return null

  const reclamar = async (ids: string[]) => {
    setOcupado(true)
    const reclamado = new Date().toISOString()
    const hechos = await Promise.all(ids.map((id) => editar('premios_aim', id, { reclamado })))
    if (hechos.every(Boolean)) avisar(ids.length === 1 ? 'Premio reclamado. Póntelo en tu perfil' : 'Premios reclamados. Póntelos en tu perfil')
    setOcupado(false)
  }
  return (
    <section className="grid gap-4 border-l-4 border-ambar bg-carta p-5" aria-label="Premios por reclamar">
      {pendientes.map(({ semana, premios }) => {
        const puesto = db.semanas_aim.find((f) => f.semana === semana && f.perfil_id === yo!.id)?.puesto
        return (
          <div key={semana} className="flex flex-wrap items-center justify-between gap-4">
            <div className="grid gap-3">
              <div>
                <h2 className="text-3xl">{puesto && puesto <= 3 ? `¡Quedaste ${puesto}.º!` : '¡Tienes premio!'}</h2>
                <p className="text-sm text-gris">Semana {nombreSemana(semana)}</p>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-3">
                {premios.map((p) => (
                  <li key={p.id} className="flex items-center gap-3"><MuestraPremio clave={p.premio} /><b className="font-semibold">{PREMIOS[p.premio].nombre}</b></li>
                ))}
              </ul>
            </div>
            <button className="btn-rojo" disabled={ocupado} onClick={() => void reclamar(premios.map((p) => p.id))}>{premios.length === 1 ? 'Reclamar' : `Reclamar los ${premios.length}`}</button>
          </div>
        )
      })}
    </section>
  )
}

const cuando = (semanas: string[]) => (semanas.length === 1 ? `Semana ${nombreSemana(semanas[0])}` : `${semanas.length} veces, la última ${nombreSemana(semanas[0])}`)

function EnVitrina({ premio: { clave, semanas }, puesto, mio }: { premio: EnInventario; puesto: boolean; mio: boolean }) {
  const { yo, editar, avisar } = useStore()
  const { tipo, nombre } = PREMIOS[clave]
  return (
    <li className={`flex items-center gap-3 border-l-4 bg-fondo p-3 ${puesto ? 'border-ambar' : 'border-transparent'}`}>
      <MuestraPremio clave={clave} />
      <div className="min-w-0 flex-1">
        <b className="block font-semibold">{nombre}</b>
        <span className="text-sm text-gris">{cuando(semanas)}</span>
      </div>
      {mio ? (
        <button className={puesto ? 'btn-gris' : 'btn bg-hueso text-fondo'} aria-label={`${puesto ? 'Quitar' : 'Equipar'} ${nombre}`}
          onClick={async () => { if (await editar('perfiles', yo!.id, { [tipo]: puesto ? null : clave })) avisar(puesto ? `${nombre} quitado de tu vitrina` : `${nombre} equipado`) }}>
          {puesto ? 'Quitar' : 'Equipar'}
        </button>
      ) : puesto && <span className="inline-flex shrink-0 items-center gap-1 text-sm text-ambar"><Check size={15} aria-hidden />Puesto</span>}
    </li>
  )
}

/** Los premios de aim de un jugador. En mi perfil se reclaman, se ponen y se quitan. */
export function InventarioPremios({ perfil }: { perfil: Perfil }) {
  const { db, yo } = useStore()
  const mio = perfil.id === yo!.id
  const premios = inventario(db, perfil.id)
  const puestos = equipado(db, perfil)
  const esta = (clave: ClavePremio) => puestos[PREMIOS[clave].tipo] === clave
  if (!mio && !premios.length) return null
  return (
    <section className="carta grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 className="text-3xl">{mio ? 'Tus premios de aim' : 'Premios de aim'}</h2>
        <Link to="/entrenamiento?ver=semana" className="text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver la semana de aim</Link>
      </div>
      {premios.length ? (
        <>
          {mio && <p className="-mt-2 text-sm text-gris">Puedes llevar uno de cada: {TIPOS_PREMIO.map((t) => t.nombre.toLowerCase()).join(', ').replace(/, (\w+)$/, ' e $1')}.</p>}
          <ul className="grid gap-1.5 lg:grid-cols-2">{premios.map((p) => <EnVitrina key={p.clave} premio={p} puesto={esta(p.clave)} mio={mio} />)}</ul>
        </>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2" aria-hidden>{(Object.keys(PREMIOS) as ClavePremio[]).map((c) => <MuestraPremio key={c} clave={c} apagada />)}</div>
          <p className="max-w-[60ch] text-gris">Aquí irán los marcos, títulos e insignias que ganes en la semana de aim. Los que reclames los podrás poner en tu vitrina.</p>
        </div>
      )}
    </section>
  )
}
