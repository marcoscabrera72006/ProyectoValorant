import { useMemo, useState } from 'react'
import { BookmarkPlus, Check, Copy, ExternalLink, Pencil, Plus, Search } from 'lucide-react'
import { Borrar, Cabecera, Campo, Elegir, Formulario, Modal, Pestanas, Vacio } from '../components/ui'
import { FONDOS_PREVIEW, VistaMirilla, type FondoPreview } from '../components/VistaMirilla'
import { MIRILLAS_PRO, type MirillaPro } from '../data/mirillasPro'
import { esCodigoMirillaValido, type EstiloMirilla } from '../lib/mirilla'
import { useStore } from '../lib/store'
import { copiar, num, uid } from '../lib/util'
import type { Mirilla } from '../types'

type Vista = 'equipo' | 'pros'
type FiltroEstilo = 'Todas' | EstiloMirilla
type BorradorMirilla = Partial<Pick<Mirilla, 'nombre' | 'codigo' | 'sensibilidad' | 'dpi' | 'notas'>>

function FormMirilla({ mirilla, borrador, cerrar }: { mirilla?: Mirilla; borrador?: BorradorMirilla; cerrar: () => void }) {
  const { db, yo, crear, editar, avisar } = useStore()
  const base = mirilla ?? borrador
  const [m, setM] = useState({
    perfil_id: mirilla?.perfil_id ?? yo!.id,
    nombre: base?.nombre ?? '',
    codigo: base?.codigo ?? '',
    notas: base?.notas ?? '',
    sensibilidad: base?.sensibilidad != null ? String(base.sensibilidad) : '',
    dpi: base?.dpi != null ? String(base.dpi) : '',
  })
  const [fondoForm, setFondoForm] = useState<FondoPreview>('oscuro')

  const edpi = m.sensibilidad && m.dpi ? Number(m.sensibilidad) * Number(m.dpi) : null

  return (
    <Modal titulo={mirilla ? 'Editar mirilla' : 'Añadir mirilla'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Guardar mirilla" guardar={async () => {
        const codigo = m.codigo.trim()
        if (!esCodigoMirillaValido(codigo)) {
          avisar('Ese código no parece de Valorant: empieza por 0; y va separado por puntos y comas.', true)
          return false
        }
        const datos = {
          perfil_id: m.perfil_id,
          nombre: m.nombre.trim(),
          codigo,
          sensibilidad: m.sensibilidad ? Number(m.sensibilidad) : null,
          dpi: m.dpi ? Number(m.dpi) : null,
          notas: m.notas.trim(),
        }
        const ok = mirilla
          ? await editar('mirillas', mirilla.id, datos)
          : await crear('mirillas', { id: uid(), creado: new Date().toISOString(), ...datos })
        if (ok) avisar('Mirilla guardada')
        return ok
      }}>
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Vista previa</span>
            <div className="flex gap-1">
              {FONDOS_PREVIEW.map((f) => (
                <button
                  key={f.v}
                  type="button"
                  aria-pressed={fondoForm === f.v}
                  onClick={() => setFondoForm(f.v)}
                  className={`px-2 py-0.5 text-xs ${fondoForm === f.v ? 'bg-hueso font-semibold text-fondo' : 'bg-alza text-gris hover:text-hueso'}`}
                >
                  {f.t}
                </button>
              ))}
            </div>
          </div>
          <VistaMirilla codigo={m.codigo} fondo={fondoForm} tamano="grande" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Jugador">
            <Elegir valor={m.perfil_id} opciones={db.perfiles.map((p) => ({ v: p.id, t: p.nombre }))} cambiar={(perfil_id) => setM({ ...m, perfil_id })} />
          </Campo>
          <Campo nombre="Nombre">
            <input className="campo" required value={m.nombre} onChange={(e) => setM({ ...m, nombre: e.target.value })} placeholder="Punto verde" />
          </Campo>
        </div>

        <Campo nombre="Código de mirilla" ayuda="En Valorant: Ajustes, Mirilla, y el botón de exportar código de perfil.">
          <input className="campo" required value={m.codigo} onChange={(e) => setM({ ...m, codigo: e.target.value })} placeholder="0;P;…" />
        </Campo>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Campo nombre="Sensibilidad">
            <input type="number" step="any" min={0.001} className="campo" value={m.sensibilidad} onChange={(e) => setM({ ...m, sensibilidad: e.target.value })} placeholder="0.35" />
          </Campo>
          <Campo nombre="DPI">
            <input type="number" min={50} step={1} className="campo" value={m.dpi} onChange={(e) => setM({ ...m, dpi: e.target.value })} placeholder="800" />
          </Campo>
          <div className="col-span-2 grid content-end sm:col-span-1">
            <span className="text-sm text-gris">eDPI</span>
            <span className="font-titulo text-3xl leading-none font-semibold">{edpi && Number.isFinite(edpi) ? num(edpi, 0) : '—'}</span>
          </div>
        </div>

        <Campo nombre="Notas">
          <input className="campo" value={m.notas} onChange={(e) => setM({ ...m, notas: e.target.value })} placeholder="Opcional: para qué mapas o armas la usas" />
        </Campo>
      </Formulario>
    </Modal>
  )
}

export default function Mirillas() {
  const { db, borrar, avisar } = useStore()
  const [vista, setVista] = useState<Vista>('equipo')
  const [fondo, setFondo] = useState<FondoPreview>('oscuro')
  const [busqueda, setBusqueda] = useState('')
  const [estilo, setEstilo] = useState<FiltroEstilo>('Todas')
  const [jugadorEquipo, setJugadorEquipo] = useState('')
  const [form, setForm] = useState<{ mirilla?: Mirilla; borrador?: BorradorMirilla } | null>(null)
  const [copiada, setCopiada] = useState('')

  const copiarCodigo = async (id: string, codigo: string) => {
    if (await copiar(codigo)) {
      setCopiada(id)
      setTimeout(() => setCopiada((actual) => (actual === id ? '' : actual)), 2000)
    } else {
      avisar('El navegador no deja copiar. Selecciona el código a mano.', true)
    }
  }

  const mirillasEquipo = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return [...db.mirillas]
      .filter((m) => {
        if (jugadorEquipo && m.perfil_id !== jugadorEquipo) return false
        if (!q) return true
        const autor = db.perfiles.find((p) => p.id === m.perfil_id)?.nombre ?? ''
        return m.nombre.toLowerCase().includes(q) || m.notas.toLowerCase().includes(q) || autor.toLowerCase().includes(q)
      })
      .sort((a, b) => a.creado.localeCompare(b.creado))
  }, [db.mirillas, db.perfiles, jugadorEquipo, busqueda])

  const mirillasPros = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return MIRILLAS_PRO.filter((p) => {
      if (estilo !== 'Todas' && p.estilo !== estilo) return false
      if (!q) return true
      return p.jugador.toLowerCase().includes(q) || p.equipo.toLowerCase().includes(q) || p.nota.toLowerCase().includes(q)
    })
  }, [busqueda, estilo])

  const abrirDesdePro = (pro: MirillaPro) => {
    setForm({
      borrador: {
        nombre: `La de ${pro.jugador}`,
        codigo: pro.codigo,
        sensibilidad: pro.sensibilidad ?? null,
        dpi: pro.dpi ?? null,
        notas: pro.nota,
      },
    })
  }

  return (
    <>
      <Cabecera titulo="Mirillas y ajustes" texto="Copia cualquier código en un clic y pégalo en Valorant (Ajustes > Mirilla > Importar código de perfil).">
        <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Añadir mirilla</button>
      </Cabecera>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre="Sección de mirillas"
          valor={vista}
          cambiar={(v) => { setVista(v); setBusqueda('') }}
          opciones={[
            { v: 'equipo', t: `Del equipo (${db.mirillas.length})` },
            { v: 'pros', t: `Pros (${MIRILLAS_PRO.length})` },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium tracking-wide text-gris uppercase">Fondo</span>
          <Pestanas
            nombre="Fondo de vista previa"
            valor={fondo}
            cambiar={setFondo}
            opciones={FONDOS_PREVIEW.map((f) => ({ v: f.v, t: f.t }))}
          />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gris" aria-hidden />
          <input
            type="search"
            className="campo pl-9"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={vista === 'equipo' ? 'Buscar mirilla o jugador…' : 'Buscar pro o equipo (TenZ, Fnatic…)'}
            aria-label="Buscar mirillas"
          />
        </div>

        {vista === 'equipo' ? (
          <select className="campo w-auto!" aria-label="Filtrar por jugador" value={jugadorEquipo} onChange={(e) => setJugadorEquipo(e.target.value)}>
            <option value="">Todo el equipo</option>
            {db.perfiles.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        ) : (
          <Pestanas
            nombre="Filtrar por estilo"
            valor={estilo}
            cambiar={setEstilo}
            opciones={['Todas', 'Cruz', 'Punto', 'Clásica', 'Especial'] as const}
          />
        )}
      </div>

      {vista === 'equipo' && (
        <>
          {!mirillasEquipo.length && (
            <Vacio accion={!db.mirillas.length ? <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Añadir la primera</button> : undefined}>
              {db.mirillas.length ? 'No hay mirillas que coincidan con el filtro.' : 'Nadie ha compartido su mirilla todavía. Empieza tú o guarda alguna de la pestaña Pros.'}
            </Vacio>
          )}
          <ul className="grid gap-4 md:grid-cols-2">
            {mirillasEquipo.map((m) => (
              <li key={m.id} className="carta grid content-start gap-4">
                <div className="flex items-start gap-4">
                  <VistaMirilla codigo={m.codigo} fondo={fondo} />
                  <div className="min-w-0 flex-1">
                    <header className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="pt-0.5 text-3xl break-words">{m.nombre}</h2>
                        <p className="text-sm text-gris">{db.perfiles.find((p) => p.id === m.perfil_id)?.nombre}</p>
                      </div>
                      <div className="-mt-1 -mr-2 flex shrink-0">
                        <button className="btn-icono" aria-label={`Editar ${m.nombre}`} onClick={() => setForm({ mirilla: m })}><Pencil size={17} /></button>
                        <Borrar que={m.nombre} alBorrar={() => borrar('mirillas', m.id)} />
                      </div>
                    </header>
                    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
                      {([
                        ['Sens', m.sensibilidad?.toLocaleString('es-ES', { maximumFractionDigits: 4 })],
                        ['DPI', m.dpi],
                        ['eDPI', m.sensibilidad && m.dpi && num(m.sensibilidad * m.dpi, 0)],
                      ] as const).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-xs text-gris">{k}</dt>
                          <dd className="font-titulo text-2xl leading-none font-semibold">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {m.notas && <p className="text-sm text-gris break-words">{m.notas}</p>}
                <code className="bg-fondo px-3 py-2 font-sans text-xs break-all select-all">{m.codigo}</code>
                <button className="btn-gris justify-self-start" onClick={() => copiarCodigo(m.id, m.codigo)}>
                  {copiada === m.id ? <><Check size={16} className="text-verde" />Copiado</> : <><Copy size={16} />Copiar código</>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {vista === 'pros' && (
        <>
          {!mirillasPros.length && <Vacio>No hay ninguna mirilla pro que coincida con esa búsqueda.</Vacio>}
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mirillasPros.map((pro) => (
              <li key={pro.id} className="carta grid content-start gap-3">
                <div className="flex items-start gap-4">
                  <VistaMirilla codigo={pro.codigo} fondo={fondo} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="pt-0.5 text-3xl break-words">{pro.jugador}</h2>
                      <span className="ficha">{pro.estilo}</span>
                    </div>
                    <p className="text-sm text-gris">{pro.equipo}</p>
                    {pro.sensibilidad && pro.dpi && (
                      <p className="mt-2 text-xs text-gris">
                        Sens <strong className="text-hueso">{pro.sensibilidad}</strong> · DPI <strong className="text-hueso">{pro.dpi}</strong> · eDPI <strong className="text-hueso">{num(pro.sensibilidad * pro.dpi, 0)}</strong>
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-sm text-gris break-words">{pro.nota}</p>
                <code className="bg-fondo px-3 py-1.5 font-sans text-xs break-all select-all">{pro.codigo}</code>

                <div className="flex flex-wrap gap-2">
                  <button className="btn-rojo" onClick={() => copiarCodigo(pro.id, pro.codigo)}>
                    {copiada === pro.id ? <><Check size={16} />Copiado</> : <><Copy size={16} />Copiar código</>}
                  </button>
                  <button className="btn-gris" onClick={() => abrirDesdePro(pro)} title="Guardar copia en las mirillas del equipo">
                    <BookmarkPlus size={16} />Guardar en equipo
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-gris">
            ¿Buscas alguna otra? Puedes explorar más códigos en{' '}
            <a
              href="https://op.gg/es/valorant/crosshairs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-hueso underline underline-offset-4 hover:text-rojo"
            >
              OP.GG Crosshairs <ExternalLink size={14} aria-hidden />
            </a>{' '}
            o en{' '}
            <a
              href="https://www.valorantcrosshairdb.com/es/crosshairs/professional/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-hueso underline underline-offset-4 hover:text-rojo"
            >
              Valorant Crosshair DB <ExternalLink size={14} aria-hidden />
            </a>{' '}
            y añadirlos con el botón «Añadir mirilla».
          </p>
        </>
      )}

      {form && <FormMirilla mirilla={form.mirilla} borrador={form.borrador} cerrar={() => setForm(null)} />}
    </>
  )
}
