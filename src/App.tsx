import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Marca } from './components/Logo'
import { Avisos } from './components/ui'
import { cargadores } from './lib/precarga'
import { useStore } from './lib/store'
import { errorConfig } from './lib/supabase'
import Entrada, { QuienEres } from './pages/Entrada'
import Inicio from './pages/Inicio'
import Equipo from './pages/Equipo'
import Mapas from './pages/Mapas'

const Perfil = lazy(cargadores['/equipo/:id'])
const Diario = lazy(cargadores['/diario'])
const Entrenamiento = lazy(cargadores['/entrenamiento'])
const MapaDetalle = lazy(cargadores['/mapas/:id'])
const Calendario = lazy(cargadores['/calendario'])
const Vods = lazy(cargadores['/vods'])
const Partidas = lazy(cargadores['/partidas'])
const Mirillas = lazy(cargadores['/mirillas'])
const Casino = lazy(cargadores['/casino'])
const Sorteo = lazy(cargadores['/sorteo'])

function Aparte({ titulo, texto, boton }: { titulo: string; texto: string; boton?: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center justify-items-start gap-5 p-6">
      <Marca />
      <h1 className="text-4xl">{titulo}</h1>
      <p className="text-gris">{texto}</p>
      {boton && <button className="btn-rojo" onClick={boton}>Reintentar</button>}
    </main>
  )
}

export default function App() {
  const { fase, error, yo, reintentar } = useStore()
  if (errorConfig) return <Aparte titulo="Falta un paso en la configuración" texto={errorConfig} />
  if (fase === 'cargando') return <main className="grid min-h-dvh place-items-center" aria-busy><Marca alto={48} /></main>
  if (fase === 'error') return <Aparte titulo="No se han podido cargar los datos" texto={error} boton={reintentar} />
  return (
    <>
      {fase === 'fuera' ? <Entrada /> : !yo ? <QuienEres /> : (
        <Layout>
          <Suspense fallback={<div className="min-h-[40dvh]" aria-busy />}>
            <Routes>
              <Route path="/" element={<Inicio />} />
              <Route path="/equipo" element={<Equipo />} />
              <Route path="/equipo/:id" element={<Perfil />} />
              <Route path="/diario" element={<Diario />} />
              <Route path="/entrenamiento" element={<Entrenamiento />} />
              <Route path="/mapas" element={<Mapas />} />
              <Route path="/mapas/:id" element={<MapaDetalle />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/vods" element={<Vods />} />
              <Route path="/partidas" element={<Partidas />} />
              <Route path="/mirillas" element={<Mirillas />} />
              <Route path="/casino" element={<Casino />} />
              <Route path="/sorteo" element={<Sorteo />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      )}
      <Avisos />
    </>
  )
}
