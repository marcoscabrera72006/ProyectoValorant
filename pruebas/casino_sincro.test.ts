import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estadoCasinoInicial, type EstadoCasinoJugador } from '../src/lib/casino'
import {
  aplicarCambio,
  calcularCambio,
  crearCambio,
  crearSincroCasino,
  desdeFilaRemota,
  TOPE_CASINO,
  type CambioCasino,
  type FilaCasinoPerfil,
  type RespuestaCambio,
} from '../src/lib/sincroCasino'

const jugador = (cambios: Partial<EstadoCasinoJugador> = {}): EstadoCasinoJugador => ({ ...estadoCasinoInicial(), ...cambios })

/** Hace de base de datos: una sola fila que cambian varias pestañas a la vez. */
function crearBaseFalsa(saldo: number) {
  let fila: FilaCasinoPerfil = {
    perfil_id: 'yo', saldo, ultimo_bonus_dia: null, ultimo_rescate_dia: null, cartas: {}, carta_destacada_id: null,
    sobres_abiertos: 0, ganancia_neta: 0, partidas_cobradas: [], bonus_entreno_semana: null, revision: 1,
  }
  const aplicados = new Set<string>()
  return {
    get fila() { return fila },
    ponerSaldoAMano(nuevo: number) { fila = { ...fila, saldo: nuevo, revision: fila.revision + 1 } },
    aplicar(cambio: CambioCasino): FilaCasinoPerfil {
      if (aplicados.has(cambio.id)) return fila
      aplicados.add(cambio.id)
      const e = aplicarCambio(desdeFilaRemota(fila), cambio)
      fila = { ...fila, saldo: e.saldo, ganancia_neta: e.gananciaNeta, cartas: e.cartas, partidas_cobradas: e.partidasCobradas, revision: fila.revision + 1 }
      return fila
    },
  }
}
type Base = ReturnType<typeof crearBaseFalsa>

const unRato = () => new Promise<void>((listo) => setImmediate(listo))

function abrirPestana(base: Base, aplicar?: (c: CambioCasino) => Promise<RespuestaCambio>) {
  const vistos: number[] = []
  let rechazos = 0
  const sincro = crearSincroCasino({
    aplicar: aplicar ?? (async (c) => ({ fila: base.aplicar(c) })),
    leer: async () => base.fila,
    esperar: unRato,
  })
  sincro.escuchar({ alCambiar: (e) => vistos.push(e.saldo), alRechazar: () => { rechazos++ } })
  sincro.recibir(base.fila)
  return { sincro, vistos, get saldo() { return vistos.at(-1) }, get rechazos() { return rechazos } }
}

test('calcularCambio y aplicarCambio llevan de un estado al otro', () => {
  const antes = jugador({ saldo: 500, cartas: { a: 2, b: 1 }, cartaDestacadaId: 'b', partidasCobradas: ['p1'] })
  const despues = jugador({
    saldo: 750, gananciaNeta: 40, sobresAbiertos: 1, cartas: { a: 1, c: 1 }, cartaDestacadaId: null,
    partidasCobradas: ['p1', 'p2'], ultimoBonusDia: '2026-12-28',
  })
  const cambio = calcularCambio(antes, despues)
  assert.ok(cambio)
  assert.equal(cambio.saldo, 250)
  assert.deepEqual(cambio.cartas, { a: -1, b: -1, c: 1 })
  assert.deepEqual(cambio.partidas_cobradas, ['p2'])
  assert.deepEqual(cambio.fijar, { ultimo_bonus_dia: '2026-12-28', carta_destacada_id: null })
  assert.deepEqual(aplicarCambio(antes, cambio), despues)
  assert.equal(calcularCambio(antes, { ...antes }), null)
})

test('jugar con el saldo antiguo en pantalla no borra un saldo puesto fuera', async () => {
  const base = crearBaseFalsa(1000)
  const p = abrirPestana(base)
  base.ponerSaldoAMano(1_001_000)
  p.sincro.encolar(crearCambio({ saldo: -10, ganancia_neta: -10 }))
  await unRato()
  assert.equal(base.fila.saldo, 1_000_990)
  assert.equal(p.saldo, 1_000_990)
})

test('dos pestañas jugando a la vez suman las dos', async () => {
  const base = crearBaseFalsa(1000)
  const ordenador = abrirPestana(base)
  const movil = abrirPestana(base)
  ordenador.sincro.encolar(crearCambio({ saldo: 200 }))
  movil.sincro.encolar(crearCambio({ saldo: -50 }))
  await unRato()
  assert.equal(base.fila.saldo, 1150)
  await ordenador.sincro.avisar(base.fila.revision)
  assert.equal(ordenador.saldo, 1150)
})

test('un cambio de fuera se ve solo, sin recargar ni jugar', async () => {
  const base = crearBaseFalsa(1000)
  const p = abrirPestana(base)
  base.ponerSaldoAMano(5000)
  await p.sincro.avisar(base.fila.revision)
  assert.equal(p.saldo, 5000)
})

test('si se corta la conexión, reintenta sin aplicar la jugada dos veces', async () => {
  const base = crearBaseFalsa(1000)
  let intentos = 0
  const p = abrirPestana(base, async (c) => {
    intentos++
    const fila = base.aplicar(c)
    return intentos < 3 ? { fallo: 'sin_conexion' } : { fila } // la base lo guarda, pero la respuesta se pierde
  })
  p.sincro.encolar(crearCambio({ saldo: 500 }))
  for (let i = 0; i < 10; i++) await unRato()
  assert.equal(intentos, 3)
  assert.equal(base.fila.saldo, 1500)
  assert.equal(p.saldo, 1500)
})

test('las jugadas rápidas se juntan mientras otra va de camino y el saldo no da saltos', async () => {
  const base = crearBaseFalsa(1000)
  const enviados: CambioCasino[] = []
  const p = abrirPestana(base, async (c) => {
    enviados.push(c)
    await unRato()
    return { fila: base.aplicar(c) }
  })
  for (let i = 0; i < 5; i++) p.sincro.encolar(crearCambio({ saldo: -100 }))
  p.sincro.recibir(base.fila) // una lectura que llega a media jugada no devuelve lo apostado
  for (let i = 0; i < 10; i++) await unRato()
  assert.deepEqual(enviados.map((c) => c.saldo), [-100, -400])
  assert.deepEqual(p.vistos, [1000, 500, 500])
  assert.equal(base.fila.saldo, 500)
})

test('los cobros no se juntan con jugadas: si ya estaba cobrado se descarta solo el cobro', async () => {
  const base = crearBaseFalsa(1000)
  const enviados: CambioCasino[] = []
  const p = abrirPestana(base, async (c) => {
    enviados.push(c)
    await unRato()
    return { fila: base.aplicar(c) }
  })
  p.sincro.encolar(crearCambio({ saldo: -10 }))
  p.sincro.encolar(crearCambio({ saldo: -20 }))
  p.sincro.encolar(crearCambio({ saldo: 300, fijar: { ultimo_bonus_dia: '2026-12-28' } }))
  p.sincro.encolar(crearCambio({ saldo: -30 }))
  p.sincro.encolar(crearCambio({ saldo: 200, partidas_cobradas: ['p1'] }))
  for (let i = 0; i < 20; i++) await unRato()
  assert.deepEqual(enviados.map((c) => c.saldo), [-10, -20, 300, -30, 200])
})

test('si la base rechaza una jugada, avisa y vuelve al saldo real', async () => {
  const base = crearBaseFalsa(1000)
  const p = abrirPestana(base, async () => ({ fallo: 'rechazado' }))
  p.sincro.encolar(crearCambio({ saldo: 500 }))
  await unRato()
  assert.equal(p.saldo, 1000)
  assert.equal(p.rechazos, 1)
})

test('una lectura vieja que llega tarde no pisa el saldo nuevo', async () => {
  const base = crearBaseFalsa(1000)
  const p = abrirPestana(base)
  const lecturaVieja = base.fila
  p.sincro.encolar(crearCambio({ saldo: 250 }))
  await unRato()
  p.sincro.recibir(lecturaVieja)
  assert.equal(p.saldo, 1250)
})

test('un premio de miles de millones se cuenta entero y el saldo no pasa del tope', () => {
  const rico = jugador({ saldo: 200_000_000 })
  const pleno = aplicarCambio(rico, crearCambio({ saldo: 7_000_000_000, ganancia_neta: 7_000_000_000 }))
  assert.equal(pleno.saldo, 7_200_000_000)
  assert.equal(pleno.gananciaNeta, 7_000_000_000)
  const disparate = aplicarCambio(pleno, crearCambio({ saldo: 1e30, ganancia_neta: -1e30 }))
  assert.equal(disparate.saldo, TOPE_CASINO)
  assert.equal(disparate.gananciaNeta, -TOPE_CASINO)
})
