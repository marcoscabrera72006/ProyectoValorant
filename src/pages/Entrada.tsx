import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { EscudoAnimado } from '../components/EscudoAnimado'
import { Wordmark } from '../components/Logo'
import { FormPerfil } from '../components/FormPerfil'
import { Avatar, Campo } from '../components/ui'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { buscaPerfil } from '../lib/util'

export default function Entrada() {
  const { entrar, nombre: ultimo } = useStore()
  const [nombre, setNombre] = useState(ultimo)
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  return (
    <main className="lienzo-tactico mx-auto grid min-h-dvh max-w-6xl content-center gap-8 overflow-hidden p-6 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-16 lg:p-16">
      <div className="grid gap-6">
        <h1 className="hero-titulo">
          <span className="sr-only">El Melo</span>
          <Wordmark className="h-auto w-[min(100%,22rem)] sm:w-[min(100%,28rem)]" destacarM />
        </h1>
        <EscudoAnimado className="hidden w-64 sm:block lg:w-80" />
      </div>
      <form className="carta grid w-full max-w-md gap-4 border-t-2 border-t-rojo p-6 shadow-2xl sm:p-8" onSubmit={async (e) => {
        e.preventDefault()
        if (ocupado) return
        setOcupado(true)
        setError('')
        const malo = await entrar(nombre.trim(), clave)
        if (malo) { setError(malo); setOcupado(false) }
      }}>
        <div>
          <h2 className="text-4xl">Entra al vestuario</h2>
          <p className="text-gris">Tu nombre y la contraseña del equipo.</p>
          {backend.modo === 'local' && <p className="text-sm text-ambar">Modo local de prueba: vale cualquier contraseña.</p>}
        </div>
        <Campo nombre="Tu nombre">
          <input className="campo" required pattern=".*\S.*" maxLength={40} autoComplete="nickname" autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </Campo>
        <Campo nombre="Contraseña del equipo">
          <span className="relative">
            <input className="campo pr-11!" required type={ver ? 'text' : 'password'} autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
            <button type="button" className="btn-icono absolute top-0 right-0" aria-label={ver ? 'Ocultar contraseña' : 'Ver contraseña'} onClick={() => setVer(!ver)}>
              {ver ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </Campo>
        {error && <p role="alert" className="border-l-4 border-rojo bg-alza px-3 py-2 text-sm">{error}</p>}
        <button className="btn-rojo min-h-12 text-base" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}

/** Tras la contraseña: si el nombre ya tiene perfil, entra directo; si no, se crea en el momento. */
export function QuienEres() {
  const { db, nombre, elegirPerfil, salir } = useStore()
  const mio = buscaPerfil(db.perfiles, nombre)
  const [creando, setCreando] = useState(false)
  useEffect(() => { if (mio) elegirPerfil(mio.id) }, [mio, elegirPerfil])
  if (mio) return null
  return (
    <main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-6 p-6">
      {creando ? (
        <div className="bg-carta p-6 sm:p-8">
          <h1 className="mb-5 text-4xl">Crea tu perfil</h1>
          <FormPerfil nombreInicial={nombre} cerrar={() => setCreando(false)} alGuardar={elegirPerfil} />
        </div>
      ) : (
        <>
          <div>
            <h1 className="text-5xl">¡Aquí hay sitio, {nombre}!</h1>
            <p className="text-gris">Todavía no hay ningún perfil con ese nombre. Créalo ahora y ya estás dentro.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-rojo" onClick={() => setCreando(true)}>Crear mi perfil</button>
            <button className="btn-gris" onClick={() => void salir()}>Volver</button>
          </div>
          {db.perfiles.length > 0 && (
            <div className="grid gap-3">
              <p className="text-gris">¿Ya tenías perfil con otro nombre? Elígelo:</p>
              <div className="flex flex-wrap gap-2">
                {db.perfiles.map((p) => (
                  <button key={p.id} className="flex items-center gap-2 bg-carta pr-4 hover:bg-alza" onClick={() => elegirPerfil(p.id)}>
                    <Avatar perfil={p} />{p.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  )
}
