import { useState } from 'react'
import { RUTINAS_BASE } from '../data/rutinasEntreno'
import { useStore } from '../lib/store'
import { hoy, sumaDias, uid } from '../lib/util'
import type { DireccionMetrica } from '../types'
import { Campo, Elegir, Formulario, Modal } from './ui'

export function FormDuelo({ cerrar }: { cerrar: () => void }) {
  const { db, yo, crear, avisar } = useStore()
  const rivales = db.perfiles.filter((p) => p.id !== yo!.id)

  const [rivalId, setRivalId] = useState(rivales[0]?.id ?? '')
  const [titulo, setTitulo] = useState('30 bots en Difícil')
  const [unidad, setUnidad] = useState('bots')
  const [direccion, setDireccion] = useState<DireccionMetrica>('mayor')
  const [valorRetador, setValorRetador] = useState('')
  const [fechaLimite, setFechaLimite] = useState(sumaDias(hoy(), 7))

  const aplicarPreset = (p: (typeof RUTINAS_BASE)[number]) => {
    setTitulo(p.nombre)
    setUnidad(p.unidad)
    setDireccion(p.direccion)
  }

  return (
    <Modal titulo="Lanzar duelo 1v1" cerrar={cerrar}>
      <Formulario
        cerrar={cerrar}
        boton="Retar"
        guardar={async () => {
          if (!rivalId) { avisar('Elige a qué compañero quieres retar.', true); return false }
          const t = titulo.trim()
          if (!t) { avisar('Escribe en qué consiste el reto.', true); return false }
          const v = valorRetador.trim() ? Number(valorRetador) : null
          if (v !== null && !Number.isFinite(v)) { avisar('Tu marca inicial tiene que ser un número.', true); return false }

          const ok = await crear('duelos', {
            id: uid(),
            retador_id: yo!.id,
            rival_id: rivalId,
            titulo: t,
            unidad: unidad.trim(),
            direccion,
            valor_retador: v,
            valor_rival: null,
            fecha_limite: fechaLimite,
            estado: 'Activo',
            creado: new Date().toISOString(),
          })
          if (ok) avisar('¡Duelo lanzado!')
          return ok
        }}
      >
        <Campo nombre="¿A quién retas?">
          <Elegir
            valor={rivalId}
            cambiar={setRivalId}
            opciones={rivales.map((p) => ({ v: p.id, t: p.nombre }))}
          />
        </Campo>

        <div className="flex flex-wrap gap-1.5">
          {RUTINAS_BASE.slice(0, 5).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => aplicarPreset(p)}
              className="bg-alza px-2.5 py-1 text-xs text-hueso hover:bg-linea"
            >
              {p.nombre}
            </button>
          ))}
        </div>

        <Campo nombre="Prueba del duelo">
          <input className="campo" required maxLength={90} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Mejor HS % en 5 rankeds, 30 bots Difícil…" />
        </Campo>

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo nombre="Unidad">
            <input className="campo" value={unidad} onChange={(e) => setUnidad(e.target.value)} placeholder="bots, s, %…" />
          </Campo>
          <Campo nombre="Quién gana">
            <Elegir
              valor={direccion}
              cambiar={setDireccion}
              opciones={[
                { v: 'mayor', t: 'Marca más alta' },
                { v: 'menor', t: 'Marca más baja' },
              ]}
            />
          </Campo>
          <Campo nombre="Fecha límite">
            <input type="date" className="campo" required value={fechaLimite} onChange={(e) => setFechaLimite(e.target.value)} />
          </Campo>
        </div>

        <Campo nombre="Tu marca inicial (opcional)" ayuda="Pon tu marca ya para meter presión desde el minuto 1.">
          <input type="number" step="any" className="campo sm:max-w-44" value={valorRetador} onChange={(e) => setValorRetador(e.target.value)} placeholder="19" />
        </Campo>
      </Formulario>
    </Modal>
  )
}
