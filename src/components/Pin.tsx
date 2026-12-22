import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import type { EstadoPin } from '../types'
import { Campo, Formulario, Modal } from './ui'

/** Estado del diario privado de quien ha entrado, en este dispositivo. */
export function usePin() {
  const { yo, avisar } = useStore()
  const [estado, setEstado] = useState<EstadoPin | null>(null)
  const id = yo!.id
  const mirar = () => backend.pinEstado(id).then(setEstado).catch((e: Error) => avisar(e.message, true))
  useEffect(() => { void mirar() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  return { estado, mirar }
}

export function ModalPin({ estado, cerrar, alAbrir }: { estado: EstadoPin; cerrar: () => void; alAbrir: () => unknown }) {
  const { yo, refrescar, avisar } = useStore()
  const [pin, setPin] = useState('')
  const [otra, setOtra] = useState('')
  const modo = estado.abierto ? 'cambiar' : estado.tiene_pin ? 'abrir' : 'crear'
  return (
    <Modal cerrar={cerrar} titulo={{ cambiar: 'Cambiar el PIN', abrir: 'Abre tu diario privado', crear: 'Crea el PIN de tu diario' }[modo]}>
      <Formulario cerrar={cerrar} boton={{ cambiar: 'Cambiar PIN', abrir: 'Abrir diario', crear: 'Crear PIN' }[modo]} guardar={async () => {
        if (modo !== 'abrir' && pin !== otra) { avisar('Los dos PIN no coinciden.', true); return false }
        try {
          const r = await (modo === 'cambiar' ? backend.pinCambiar(yo!.id, pin) : backend.pinUsar(yo!.id, pin))
          if (!r.ok) { avisar(r.mensaje!, true); return false }
          await Promise.all([refrescar('diario'), refrescar('comentarios'), refrescar('reacciones')])
          avisar({ cambiar: 'PIN cambiado', abrir: 'Diario privado abierto', crear: 'PIN creado' }[modo])
          await alAbrir()
          return true
        } catch (e) { avisar((e as Error).message, true); return false }
      }}>
        <p className="text-gris">{{
          crear: 'La contraseña del equipo la sabemos todos, así que tus entradas privadas van con un PIN que solo sabes tú. Te lo pediremos una vez en cada dispositivo.',
          abrir: 'Escribe tu PIN para ver y guardar entradas privadas en este dispositivo.',
          cambiar: 'Los demás dispositivos donde lo tuvieras abierto te pedirán el PIN nuevo.',
        }[modo]}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre={modo === 'abrir' ? 'PIN' : 'PIN nuevo'} ayuda={modo === 'abrir' ? undefined : 'De 6 a 12 números'}>
            <input className="campo tracking-widest" type="password" inputMode="numeric" pattern="\d{6,12}" title="De 6 a 12 números" autoComplete="off" required value={pin} onChange={(e) => setPin(e.target.value)} />
          </Campo>
          {modo !== 'abrir' && (
            <Campo nombre="Repite el PIN"><input className="campo tracking-widest" type="password" inputMode="numeric" autoComplete="off" required value={otra} onChange={(e) => setOtra(e.target.value)} /></Campo>
          )}
        </div>
        {modo === 'crear' && <p className="border-l-4 border-ambar bg-alza px-3 py-2 text-sm">Apúntalo: si lo olvidas, solo puede quitarlo quien administra la base de datos del equipo.</p>}
      </Formulario>
    </Modal>
  )
}
