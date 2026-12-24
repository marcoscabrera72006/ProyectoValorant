import { useMemo, useState } from 'react'
import { BookmarkPlus, Check, Copy, ExternalLink, Pencil, Plus, Search } from 'lucide-react'
import { ProbarMirilla } from '../components/ProbarMirilla'
import { DatosSensibilidad, TarjetaSensibilidad } from '../components/Sensibilidad'
import { Borrar, Cabecera, Campo, Elegir, Formulario, Interruptor, Modal, Pestanas, Vacio } from '../components/ui'
import { FONDOS_PREVIEW, VistaMirilla, type FondoPreview } from '../components/VistaMirilla'
import { MIRILLAS_PRESET } from '../data/mirillasPreset'
import { MIRILLAS_PRO, type MirillaPro } from '../data/mirillasPro'
import { parseValorantCrosshair, type EstiloMirilla } from '../lib/mirilla'
import { difiere, resumenRaton } from '../lib/sensibilidad'
import { useStore } from '../lib/store'
import { copiar, num, uid } from '../lib/util'
import type { AjustesRaton, Mirilla } from '../types'

type Vista = 'equipo' | 'web' | 'pros'
type FiltroEstilo = 'Todas' | EstiloMirilla
type BorradorMirilla = Partial<Pick<Mirilla, 'nombre' | 'codigo' | 'sensibilidad' | 'dpi' | 'notas'>>

function FormMirilla({ mirilla, borrador, cerrar }: { mirilla?: Mirilla; borrador?: BorradorMirilla; cerrar: () => void }) {
  const { db, yo, crear, editar, avisar, setActiveCrosshair } = useStore()
  const base = mirilla ?? borrador
  const [m, setM] = useState({
    perfil_id: mirilla?.perfil_id ?? yo!.id,
    nombre: base?.nombre ?? '',
    codigo: base?.codigo ?? '',
    notas: base?.notas ?? '',
  })
  // Un apunte que ya traía la mirilla. La sensibilidad de cada jugador se cambia en su perfil, no aquí.
  const [apunte, setApunte] = useState<AjustesRaton>({ sensibilidad: base?.sensibilidad, dpi: base?.dpi })
  const [fondoForm, setFondoForm] = useState<FondoPreview>('oscuro')
  const [usar, setUsar] = useState(true)
  // Las editadas no lo preguntan: si es la que se está usando, el entrenamiento ya la sigue.
  const ofreceUsar = !mirilla && m.perfil_id === yo!.id
  const leida = parseValorantCrosshair(m.codigo)
  const error = !leida.ok && m.codigo.trim() ? leida.error : ''

  return (
    <Modal titulo={mirilla ? 'Editar mirilla' : 'Añadir mirilla'} cerrar={cerrar}>
      <Formulario cerrar={cerrar} boton="Guardar mirilla" guardar={async () => {
        if (!leida.ok) { avisar(leida.error, true); return false }
        const id = mirilla?.id ?? uid()
        const datos = {
          perfil_id: m.perfil_id,
          nombre: m.nombre.trim(),
          codigo: leida.codigo,
          sensibilidad: apunte.sensibilidad ?? null,
          dpi: apunte.dpi ?? null,
          notas: m.notas.trim(),
        }
        const ok = mirilla
          ? await editar('mirillas', mirilla.id, datos)
          : await crear('mirillas', { id, creado: new Date().toISOString(), ...datos })
        if (ok && ofreceUsar && usar) setActiveCrosshair({ ref: `mirilla:${id}`, nombre: datos.nombre, codigo: datos.codigo })
        if (ok) avisar(ofreceUsar && usar ? 'Mirilla guardada y puesta en el entrenamiento' : 'Mirilla guardada')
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
          <input className="campo" required autoComplete="off" spellCheck={false} aria-invalid={!!error} value={m.codigo} onChange={(e) => setM({ ...m, codigo: e.target.value })} placeholder="0;P;…" />
        </Campo>
        {error && <p role="status" className="-mt-2 text-sm text-ambar">{error}</p>}
        {ofreceUsar && <Interruptor activo={usar} cambiar={setUsar}>Usarla en el entrenamiento</Interruptor>}

        {resumenRaton(apunte) && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-fondo px-4 py-3 text-sm">
            <p className="text-gris">Apuntada con <span className="text-hueso">{resumenRaton(apunte)}</span>. No cambia la sensibilidad del perfil.</p>
            <button type="button" className="underline underline-offset-4" onClick={() => setApunte({})}>Quitar</button>
          </div>
        )}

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

  const autorDe = (m: Mirilla) => db.perfiles.find((p) => p.id === m.perfil_id)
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
      <Cabecera titulo="Mirillas y sensibilidad" texto="Tu DPI y tu sensibilidad, y los códigos de mirilla del equipo. Pruébalos en el entrenamiento o cópialos y pégalos en Valorant (Ajustes > Mirilla > Importar código de perfil).">
        <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Añadir mirilla</button>
      </Cabecera>

      <TarjetaSensibilidad />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre="Sección de mirillas"
          valor={vista}
          cambiar={(v) => { setVista(v); setBusqueda('') }}
          opciones={[
            { v: 'equipo', t: `Del equipo (${db.mirillas.length})` },
            { v: 'web', t: `De la web (${MIRILLAS_PRESET.length})` },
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

      {vista !== 'web' && <div className="mb-6 flex flex-wrap items-center gap-3">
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
      </div>}

      {vista === 'equipo' && (
        <>
          {!mirillasEquipo.length && (
            <Vacio accion={!db.mirillas.length ? <button className="btn-rojo" onClick={() => setForm({})}><Plus size={17} />Añadir la primera</button> : undefined}>
              {db.mirillas.length ? 'No hay mirillas que coincidan con el filtro.' : 'Nadie ha compartido su mirilla todavía. Empieza tú, o prueba alguna de la web o de los pros.'}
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
                        <p className="text-sm text-gris">{autorDe(m)?.nombre}</p>
                      </div>
                      <div className="-mt-1 -mr-2 flex shrink-0">
                        <button className="btn-icono" aria-label={`Editar ${m.nombre}`} onClick={() => setForm({ mirilla: m })}><Pencil size={17} /></button>
                        <Borrar que={m.nombre} alBorrar={() => borrar('mirillas', m.id)} />
                      </div>
                    </header>
                    <div className="mt-3 grid gap-1.5">
                      <DatosSensibilidad perfil={autorDe(m) ?? {}} />
                      {difiere(autorDe(m) ?? {}, m) && <p className="text-sm text-gris">Mirilla apuntada con {resumenRaton(m)}.</p>}
                    </div>
                  </div>
                </div>

                {m.notas && <p className="text-sm text-gris break-words">{m.notas}</p>}
                <code className="bg-fondo px-3 py-2 font-sans text-xs break-all select-all">{m.codigo}</code>
                <div className="flex flex-wrap items-center gap-2">
                  <ProbarMirilla mirilla={{ ref: `mirilla:${m.id}`, nombre: m.nombre, codigo: m.codigo }} />
                  <button className="btn-gris" onClick={() => copiarCodigo(m.id, m.codigo)}>
                    {copiada === m.id ? <><Check size={16} className="text-verde" />Copiado</> : <><Copy size={16} />Copiar código</>}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {vista === 'web' && (
        <>
          <p className="mb-4 max-w-[65ch] text-sm text-gris">Cinco mirillas para empezar si todavía no tienes la tuya. Son códigos normales: también valen en Valorant.</p>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {MIRILLAS_PRESET.map((p) => (
              <li key={p.clave} className="carta grid content-start gap-3">
                <div className="flex items-start gap-4">
                  <VistaMirilla codigo={p.codigo} fondo={fondo} />
                  <div className="min-w-0 flex-1">
                    <h2 className="pt-0.5 text-3xl break-words">{p.nombre}</h2>
                    <p className="mt-1 text-sm text-gris">{p.nota}</p>
                  </div>
                </div>
                <code className="bg-fondo px-3 py-1.5 font-sans text-xs break-all select-all">{p.codigo}</code>
                <div className="flex flex-wrap items-center gap-2">
                  <ProbarMirilla mirilla={{ ref: `preset:${p.clave}`, nombre: p.nombre, codigo: p.codigo }} />
                  <button className="btn-gris" onClick={() => copiarCodigo(p.clave, p.codigo)}>
                    {copiada === p.clave ? <><Check size={16} className="text-verde" />Copiado</> : <><Copy size={16} />Copiar código</>}
                  </button>
                </div>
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

                <div className="flex flex-wrap items-center gap-2">
                  <ProbarMirilla mirilla={{ ref: `pro:${pro.id}`, nombre: `La de ${pro.jugador}`, codigo: pro.codigo }} />
                  <button className="btn-gris" onClick={() => copiarCodigo(pro.id, pro.codigo)}>
                    {copiada === pro.id ? <><Check size={16} className="text-verde" />Copiado</> : <><Copy size={16} />Copiar código</>}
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
