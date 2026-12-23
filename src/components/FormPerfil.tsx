import { useRef, useState } from 'react'
import { Camera, Image as ImageIcon, Sparkles, X } from 'lucide-react'
import type { Perfil, Rango, RolJugador } from '../types'
import { PREFIJO_AGENTE, PREFIJO_TARJETA, procesarFotoAvatar, tarjetaDeAvatar } from '../lib/avatar'
import { useStore } from '../lib/store'
import { RANGOS, ROLES, ROLES_JUGADOR } from '../data/juego'
import { PREMIOS, TIPOS_PREMIO, type ClavePremio, type TipoPremio } from '../data/premios'
import { ajustaPico, auraDePerfil, rangosDesde, topeRR } from '../lib/rangos'
import { equipado, inventario } from '../lib/semanaAim'
import { comoTexto, leerCampo, type TextosRaton } from '../lib/sensibilidad'
import { buscaPerfil, uid } from '../lib/util'
import { agenteAutomatico } from '../lib/vitrina'
import { FotoAgente } from './MediaValorant'
import { SelectorTarjetaValorant } from './SelectorTarjetaValorant'
import { CamposSensibilidad } from './Sensibilidad'
import { Avatar, Campo, Elegir, Formulario, Interruptor, Rolito } from './ui'

export function FormPerfil({ perfil, nombreInicial = '', cerrar, alGuardar }: {
  perfil?: Perfil; nombreInicial?: string; cerrar: () => void; alGuardar?: (id: string) => void
}) {
  const { db, yo, crear, editar, avisar } = useStore()
  const [nombre, setNombre] = useState(perfil?.nombre ?? nombreInicial)
  const [riot, setRiot] = useState(perfil?.riot_id ?? '')
  const [rol, setRol] = useState<RolJugador>(perfil?.rol_principal ?? 'Duelista')
  const [rol2, setRol2] = useState<RolJugador | ''>(perfil?.rol_secundario ?? '')
  const [rango, setRango] = useState<Rango | ''>(perfil?.rango ?? '')
  const [rr, setRr] = useState(String(perfil?.rr ?? ''))
  const [picoElegido, setPico] = useState<Rango | ''>(perfil?.rango_pico ?? '')
  const pico = ajustaPico(picoElegido, rango)
  // Solo lo que se toca aquí: si mientras cambia en otra página, guardar el perfil no lo pisa.
  const [raton, setRaton] = useState<Partial<TextosRaton>>({})
  const [agentes, setAgentes] = useState<string[]>(perfil?.agentes ?? [])
  const [mainElegido, setMain] = useState(perfil?.agente_main ?? '')
  const [avatar, setAvatar] = useState<string | null>(perfil?.avatar ?? null)
  const [verTarjetas, setVerTarjetas] = useState(false)
  const [brilloRango, setBrilloRango] = useState(Boolean(perfil?.brillo_rango))
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const inputFoto = useRef<HTMLInputElement>(null)
  const auraPreview = auraDePerfil({ rango: rango || null, rango_pico: pico || null })
  // La vitrina es cosa de cada uno: en los perfiles de los demás no se ofrece.
  const mia = !!perfil && perfil.id === yo?.id
  const misPremios = mia ? inventario(db, perfil.id).map((p) => p.clave) : []
  // Solo lo que se toque aquí, igual que con el ratón.
  const [premios, setPremios] = useState<Partial<Record<TipoPremio, ClavePremio | ''>>>({})
  // Si se quita del Main Pool, deja de ser el main.
  const main = agentes.includes(mainElegido) ? mainElegido : ''
  const automatico = perfil && agenteAutomatico(db, { id: perfil.id, agentes })
  const agenteParaAvatar = main || automatico?.nombre || agentes[0] || ''

  const elegirFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    setSubiendoFoto(true)
    try {
      const comprimida = await procesarFotoAvatar(archivo)
      setAvatar(comprimida)
    } catch (err) {
      avisar((err as Error).message, true)
    }
    setSubiendoFoto(false)
  }

  const guardar = async () => {
    const n = nombre.trim()
    const otro = buscaPerfil(db.perfiles, n)
    if (!n) { avisar('Ponle un nombre al perfil.', true); return false }
    if (otro && otro.id !== perfil?.id) { avisar(`Ya hay un perfil que se llama ${otro.nombre}.`, true); return false }
    if (riot.trim() && !/^.{3,16}#[\p{L}\p{N}]{3,5}$/u.test(riot.trim())) {
      avisar('El Riot ID va como Nombre#TAG, por ejemplo Levante#CADIZ.', true)
      return false
    }
    const datos = {
      nombre: n, riot_id: riot.trim(), rol_principal: rol, rol_secundario: rol2 && rol2 !== rol ? rol2 : null, agentes,
      rango: rango || null, rr: rango && rr ? Number(rr) : null, rango_pico: pico || null,
      ...(raton.dpi !== undefined && { dpi: leerCampo('dpi', raton.dpi) }),
      ...(raton.sensibilidad !== undefined && { sensibilidad: leerCampo('sensibilidad', raton.sensibilidad) }),
      ...(perfil && main !== (perfil.agente_main ?? '') && { agente_main: main || null }),
      ...(avatar !== (perfil?.avatar ?? null) && { avatar }),
      ...(brilloRango !== Boolean(perfil?.brillo_rango) && { brillo_rango: brilloRango }),
      ...Object.fromEntries(Object.entries(premios).map(([tipo, clave]) => [tipo, clave || null])),
    }
    const id = perfil?.id ?? uid()
    const ok = perfil ? await editar('perfiles', id, datos)
      : await crear('perfiles', { id, ...datos, creado: new Date().toISOString() })
    if (ok) { avisar('Perfil guardado'); alGuardar?.(id) }
    return ok
  }

  return (
    <Formulario guardar={guardar} cerrar={cerrar} boton="Guardar perfil">
      <div className="grid gap-3 bg-fondo p-3.5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar
            perfil={{
              id: perfil?.id ?? 'preview',
              nombre: nombre.trim() || '?',
              riot_id: riot,
              rol_principal: rol,
              rol_secundario: rol2 || null,
              agentes,
              avatar,
              creado: '',
            }}
            grande
          />
          <div className="grid min-w-0 flex-1 gap-2">
            <p className="text-sm font-medium">Foto de perfil <span className="font-normal text-gris">(imagen propia, agente o tarjeta de Valorant)</span></p>
            <div className="flex flex-wrap gap-2">
              <input ref={inputFoto} type="file" accept="image/*" className="hidden" onChange={(e) => void elegirFoto(e)} />
              <button
                type="button"
                className="btn-gris py-1.5! text-xs!"
                disabled={subiendoFoto}
                onClick={() => inputFoto.current?.click()}
              >
                <Camera size={14} />{subiendoFoto ? 'Procesando…' : 'Subir foto'}
              </button>
              <button
                type="button"
                aria-expanded={verTarjetas}
                className={`py-1.5! text-xs! ${verTarjetas ? 'btn-rojo' : 'btn-gris'}`}
                onClick={() => setVerTarjetas((v) => !v)}
              >
                <ImageIcon size={14} />Tarjeta Valorant
              </button>
              {agenteParaAvatar && (
                <button
                  type="button"
                  className="btn-gris py-1.5! text-xs!"
                  onClick={() => { setAvatar(`${PREFIJO_AGENTE}${agenteParaAvatar}`); setVerTarjetas(false) }}
                >
                  <Sparkles size={14} />Usar a {agenteParaAvatar}
                </button>
              )}
              {avatar && (
                <button
                  type="button"
                  className="btn-gris py-1.5! text-xs! text-gris hover:text-rojo"
                  onClick={() => setAvatar(null)}
                >
                  <X size={14} />Quitar
                </button>
              )}
            </div>
          </div>
        </div>
        {verTarjetas && (
          <SelectorTarjetaValorant
            activa={tarjetaDeAvatar(avatar)}
            alElegir={(uuid) => setAvatar(`${PREFIJO_TARJETA}${uuid}`)}
          />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nombre="Nombre o apodo"><input className="campo" required maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} /></Campo>
        <Campo nombre="Riot ID"><input className="campo" value={riot} onChange={(e) => setRiot(e.target.value)} placeholder="Nombre#TAG" /></Campo>
        <Campo nombre="Rol principal"><Elegir valor={rol} opciones={ROLES_JUGADOR} cambiar={(nuevo) => { setRol(nuevo); if (rol2 === nuevo) setRol2('') }} /></Campo>
        <Campo nombre="Rol secundario"><Elegir valor={rol2} opciones={ROLES_JUGADOR.filter((r) => r !== rol)} cambiar={setRol2} vacio="Ninguno" /></Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo nombre="Rango competitivo"><Elegir valor={rango} opciones={RANGOS} cambiar={setRango} vacio="Sin clasificar" /></Campo>
        <Campo nombre="RR (opcional)">
          <input type="number" min={0} max={rango ? topeRR(rango) : undefined} className="campo disabled:opacity-50" disabled={!rango}
            value={rango ? rr : ''} onChange={(e) => setRr(e.target.value)} placeholder={rango ? '45' : ''} />
        </Campo>
        <Campo nombre="Pico de rango (opcional)"><Elegir valor={pico} opciones={rangosDesde(rango)} cambiar={setPico} vacio="Sin indicar" /></Campo>
      </div>
      <div className="bg-fondo px-3.5 py-2.5">
        <Interruptor activo={brilloRango} cambiar={setBrilloRango}>
          <span>
            Iluminar mi tarjeta con el color de mi rango
            {auraPreview && <span className={`ml-1.5 font-semibold ${auraPreview.texto}`}>({auraPreview.nombre})</span>}
          </span>
        </Interruptor>
      </div>
      <CamposSensibilidad cambiar={(campo, texto) => setRaton({ ...raton, [campo]: texto })}
        textos={{ dpi: raton.dpi ?? comoTexto(perfil?.dpi), sensibilidad: raton.sensibilidad ?? comoTexto(perfil?.sensibilidad) }} />
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Main Pool <span className="font-normal text-gris">({agentes.length} elegidos)</span></legend>
        {ROLES.map((r) => (
          <div key={r} className="grid gap-1.5">
            <span className="text-sm text-gris"><Rolito rol={r} /></span>
            <div className="flex flex-wrap gap-1.5">
              {db.agentes.filter((a) => a.rol === r).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((a) => {
                const si = agentes.includes(a.nombre)
                return (
                  <button key={a.id} type="button" aria-pressed={si}
                    onClick={() => setAgentes(si ? agentes.filter((x) => x !== a.nombre) : [...agentes, a.nombre])}
                    className={`inline-flex min-h-9 items-center gap-2 pr-3 pl-1.5 text-sm ${si ? 'bg-hueso font-semibold text-fondo' : 'bg-alza hover:bg-linea'}`}>
                    <FotoAgente nombre={a.nombre} tamano="xs" />{a.nombre}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </fieldset>
      {mia && (
        <fieldset className="grid gap-2 border-l-4 border-rojo bg-fondo p-4">
          <legend className="sr-only">Tu vitrina</legend>
          <h3 className="text-2xl">Tu vitrina</h3>
          <p className="text-sm text-gris">El agente que sale a lo grande en tu perfil{misPremios.length ? ' y los premios de aim que llevas puestos' : ''}.</p>
          <div className="flex flex-wrap gap-1.5">
            {['', ...agentes].map((a) => (
              <button key={a} type="button" aria-pressed={main === a} onClick={() => setMain(a)}
                className={`inline-flex min-h-9 items-center gap-2 px-3 text-sm ${main === a ? 'bg-hueso font-semibold text-fondo' : 'bg-alza hover:bg-linea'}`}>
                {a ? <><FotoAgente nombre={a} tamano="xs" />{a}</> : automatico ? `Automático: ${automatico.nombre}` : 'Automático'}
              </button>
            ))}
          </div>
          <p className="text-sm text-gris">
            {agentes.length ? 'En automático sale el que más juegues según Partidas y, si no hay ninguna apuntada, el primero de tu Main Pool.' : 'Elige arriba tu Main Pool para poder fijar uno.'}
          </p>
          {!!misPremios.length && (
            <div className="mt-2 grid gap-4 sm:grid-cols-3">
              {TIPOS_PREMIO.map(({ tipo, nombre }) => {
                const mios = misPremios.filter((c) => PREMIOS[c].tipo === tipo)
                return !!mios.length && (
                  <Campo key={tipo} nombre={nombre}>
                    <Elegir valor={premios[tipo] ?? equipado(db, perfil!)[tipo] ?? ''} opciones={mios.map((c) => ({ v: c, t: PREMIOS[c].nombre }))}
                      cambiar={(c) => setPremios({ ...premios, [tipo]: c })} vacio="Ninguno" />
                  </Campo>
                )
              })}
            </div>
          )}
        </fieldset>
      )}
    </Formulario>
  )
}
