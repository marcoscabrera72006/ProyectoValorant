import { useState } from 'react'
import { Check, Copy, Pencil, Plus } from 'lucide-react'
import { Borrar, Cabecera, Campo, Elegir, Formulario, Modal, Vacio } from '../components/ui'
import { useStore } from '../lib/store'
import { copiar, num, uid } from '../lib/util'
import type { Mirilla } from '../types'

function FormMirilla({ mirilla, cerrar }: { mirilla?: Mirilla; cerrar: () => void }) {
  const { db, yo, crear, editar, avisar } = useStore()
  const [m, setM] = useState({ perfil_id: yo!.id, nombre: '', codigo: '', notas: '', ...mirilla, sensibilidad: String(mirilla?.sensibilidad ?? ''), dpi: String(mirilla?.dpi ?? '') })
  return (
    <Modal titulo={mirilla ? 'Editar mirilla' : 'Añadir mirilla'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Guardar mirilla" guardar={async () => {
        const codigo = m.codigo.trim()
        if (!/^0;[\w.;-]+$/.test(codigo)) { avisar('Ese código no parece de Valorant: empieza por 0; y va separado por puntos y comas.', true); return false }
        const datos = { perfil_id: m.perfil_id, nombre: m.nombre.trim(), codigo, sensibilidad: m.sensibilidad ? Number(m.sensibilidad) : null, dpi: m.dpi ? Number(m.dpi) : null, notas: m.notas.trim() }
        const ok = mirilla ? await editar('mirillas', mirilla.id, datos) : await crear('mirillas', { id: uid(), creado: new Date().toISOString(), ...datos })
        if (ok) avisar('Mirilla guardada')
        return ok
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Jugador"><Elegir valor={m.perfil_id} opciones={db.perfiles.map((p) => ({ v: p.id, t: p.nombre }))} cambiar={(perfil_id) => setM({ ...m, perfil_id })} /></Campo>
          <Campo nombre="Nombre"><input className="campo" required value={m.nombre} onChange={(e) => setM({ ...m, nombre: e.target.value })} placeholder="Punto verde" /></Campo>
        </div>
        <Campo nombre="Código de mirilla" ayuda="En Valorant: Ajustes, Mirilla, y el botón de exportar código de perfil."><input className="campo" required value={m.codigo} onChange={(e) => setM({ ...m, codigo: e.target.value })} placeholder="0;P;…" /></Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo nombre="Sensibilidad"><input type="number" step="any" min={0.001} className="campo" value={m.sensibilidad} onChange={(e) => setM({ ...m, sensibilidad: e.target.value })} placeholder="0.35" /></Campo>
          <Campo nombre="DPI"><input type="number" min={50} step={1} className="campo" value={m.dpi} onChange={(e) => setM({ ...m, dpi: e.target.value })} placeholder="800" /></Campo>
        </div>
        <Campo nombre="Notas"><input className="campo" value={m.notas} onChange={(e) => setM({ ...m, notas: e.target.value })} /></Campo>
      </Formulario>
    </Modal>
  )
}

export default function Mirillas() {
  const { db, borrar, avisar } = useStore()
  const [form, setForm] = useState<Mirilla | 'nueva' | null>(null)
  const [copiada, setCopiada] = useState('')
  const boton = <button className="btn-rojo" onClick={() => setForm('nueva')}><Plus size={17} />Añadir mirilla</button>
  return (
    <>
      <Cabecera titulo="Mirillas y ajustes" texto="Copia el código y pégalo en Valorant, en Ajustes, Mirilla, Importar código de perfil.">{boton}</Cabecera>
      {!db.mirillas.length && <Vacio>Nadie ha compartido su mirilla. Empieza tú.</Vacio>}
      <ul className="grid gap-4 md:grid-cols-2">
        {[...db.mirillas].sort((a, b) => a.creado.localeCompare(b.creado)).map((m) => (
          <li key={m.id} className="carta grid content-start gap-4">
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0"><h2 className="pt-1 text-3xl break-words">{m.nombre}</h2><p className="text-sm text-gris">{db.perfiles.find((p) => p.id === m.perfil_id)?.nombre}</p></div>
              <div className="-mt-1 -mr-2 flex"><button className="btn-icono" aria-label={`Editar ${m.nombre}`} onClick={() => setForm(m)}><Pencil size={17} /></button><Borrar que={m.nombre} alBorrar={() => borrar('mirillas', m.id)} /></div>
            </header>
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              {([['Sensibilidad', m.sensibilidad?.toLocaleString('es-ES', { maximumFractionDigits: 4 })], ['DPI', m.dpi], ['eDPI', m.sensibilidad && m.dpi && num(m.sensibilidad * m.dpi, 0)]] as const).filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="text-sm text-gris">{k}</dt><dd className="font-titulo text-3xl leading-none font-semibold">{v}</dd></div>
              ))}
            </dl>
            {m.notas && <p>{m.notas}</p>}
            <code className="bg-fondo px-3 py-2 font-sans text-sm break-all select-all">{m.codigo}</code>
            <button className="btn-gris justify-self-start" onClick={async () => {
              if (await copiar(m.codigo)) { setCopiada(m.id); setTimeout(() => setCopiada(''), 2000) } else avisar('El navegador no deja copiar. Selecciona el código a mano.', true)
            }}>{copiada === m.id ? <><Check size={16} className="text-verde" />Copiado</> : <><Copy size={16} />Copiar código</>}</button>
          </li>
        ))}
      </ul>
      {form && <FormMirilla mirilla={form === 'nueva' ? undefined : form} cerrar={() => setForm(null)} />}
    </>
  )
}
