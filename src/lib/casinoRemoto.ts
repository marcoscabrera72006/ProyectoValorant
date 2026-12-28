import { crearSincroCasino, type SincroCasino } from './sincroCasino'
import { casinoAplicarCambioRemoto, casinoCargarPerfilRemoto } from './supabase'

// Uno por jugador y fuera de React: si sales del Casino con una jugada a medio guardar, se termina de guardar.
const sincros = new Map<string, SincroCasino>()

export function sincroDelCasino(perfilId: string): SincroCasino {
  const existente = sincros.get(perfilId)
  if (existente) return existente
  const nueva = crearSincroCasino({
    aplicar: (cambio) => casinoAplicarCambioRemoto(perfilId, cambio),
    leer: () => casinoCargarPerfilRemoto(perfilId),
    esperar: (ms) => new Promise((listo) => setTimeout(listo, ms)),
  })
  sincros.set(perfilId, nueva)
  return nueva
}
