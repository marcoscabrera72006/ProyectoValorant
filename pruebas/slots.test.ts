import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MULTIPLICADOR_INICIAL_BONO,
  MULTIPLICADOR_MAXIMO_BONO,
  SALDO_MAXIMO_SLOTS,
  SIMBOLOS_SLOT,
  describirConexiones,
  evaluarTablero,
  limitarPremio,
  siguienteMultiplicadorBono,
  sortearTablero,
  tiradasGratis,
  type SimboloSlot,
} from '../src/lib/slots'
import { semilla } from './azar'

const simbolo = (id: string): SimboloSlot => {
  const s = SIMBOLOS_SLOT.find((x) => x.id === id)
  assert.ok(s, `no existe el símbolo ${id}`)
  return s
}

/** Tablero escrito como se ve en pantalla: tres filas de cinco. */
const tablero = (...filas: string[]): SimboloSlot[][] => {
  const ids = filas.map((f) => f.split(' '))
  return [0, 1, 2, 3, 4].map((col) => ids.map((fila) => simbolo(fila[col])))
}

test('4 del mismo agente repartidos por el tablero dan premio aunque no estén en línea ni pegados', () => {
  const ev = evaluarTablero(
    tablero('jett sova omen sage jett', 'omen cypher raze chamber sova', 'jett reyna sage cypher jett'),
    100,
    1,
  )
  assert.equal(ev.lineas.length, 0)
  assert.deepEqual(ev.grupos.map((g) => [g.simbolo.id, g.celdas.length]), [['jett', 4]])
  assert.equal(ev.premio, 80)
  assert.deepEqual([...ev.celdasGanadoras].sort(), ['0-0', '0-2', '4-0', '4-2'])
  assert.equal(describirConexiones(ev), '4 Jett')
})

test('3 sueltos no pagan y el WILD no cuenta para llegar a 4', () => {
  const ev = evaluarTablero(
    tablero('jett sova omen sage jett', 'omen cypher raze chamber sova', 'jett reyna sage wild cypher'),
    100,
    1,
  )
  assert.equal(ev.premio, 0)
  assert.equal(ev.celdasGanadoras.size, 0)
})

test('cuantos más iguales, más paga, y de 6 en adelante se queda en el tope', () => {
  const con = (n: number) => {
    const otros = ['omen', 'cypher', 'sage', 'chamber', 'raze', 'reyna', 'jett']
    const celdas = Array.from({ length: 15 }, (_, i) => simbolo(i < n ? 'sova' : otros[i % 7]))
    const matriz = [0, 1, 2, 3, 4].map((c) => [celdas[c], celdas[c + 5], celdas[c + 10]])
    return evaluarTablero(matriz, 100, 1).grupos.find((g) => g.simbolo.id === 'sova')?.pago ?? 0
  }
  assert.deepEqual([3, 4, 5, 6, 9].map(con), [0, 30, 40, 100, 100])
})

test('la línea y el grupo del mismo agente se suman, y el WILD completa la línea', () => {
  const ev = evaluarTablero(
    tablero('omen cypher jett sage raze', 'sova sova wild sova sova', 'cypher omen reyna chamber sage'),
    100,
    1,
  )
  assert.deepEqual(ev.lineas.map((l) => [l.seguidos, l.pago]), [[5, 400]])
  assert.deepEqual(ev.grupos.map((g) => g.pago), [30])
  assert.equal(ev.premio, 430)
  assert.equal(describirConexiones(ev), '1 línea + 4 Sova')
  assert.equal(evaluarTablero(tablero('omen cypher jett sage raze', 'sova sova wild sova sova', 'cypher omen reyna chamber sage'), 100, 3).premio, 1290)
})

test('una línea empieza siempre por la izquierda y un scatter la corta', () => {
  const ev = evaluarTablero(
    tablero('omen cypher jett sage raze', 'scatter reyna reyna reyna omen', 'cypher omen sova chamber sage'),
    100,
    1,
  )
  assert.equal(ev.lineas.length, 0)
})

test('los decimales de los pagos no se comen monedas', () => {
  for (const s of SIMBOLOS_SLOT) {
    for (const pago of [...s.pagosLinea, ...s.pagosGrupo]) {
      assert.equal(Number.isInteger(Math.round(pago * 100) / 10), true, `${s.id}: ${pago} no es exacto con apuesta 10`)
    }
  }
  const raze = evaluarTablero(tablero('raze omen sova jett sage', 'raze raze raze cypher omen', 'sage sova jett omen cypher'), 100, 1)
  assert.equal(raze.premio, 110 + 40)
})

test('el bono: 3 linces dan 8 tiradas, 4 o más dan 12, y solo las líneas suben el multiplicador', () => {
  assert.deepEqual([2, 3, 4, 6].map(tiradasGratis), [0, 8, 12, 12])
  assert.equal(siguienteMultiplicadorBono(1, 0), 1)
  assert.equal(siguienteMultiplicadorBono(1, 2), 2)
  assert.equal(siguienteMultiplicadorBono(MULTIPLICADOR_MAXIMO_BONO, 1), MULTIPLICADOR_MAXIMO_BONO)
})

test('un premio enorme se queda en el tope de saldo en vez de perderse', () => {
  assert.equal(limitarPremio(500, 1000), 500)
  assert.equal(limitarPremio(50_000_000 * 100, 0), SALDO_MAXIMO_SLOTS)
  assert.equal(limitarPremio(1000, SALDO_MAXIMO_SLOTS - 300), 300)
  assert.equal(limitarPremio(1000, SALDO_MAXIMO_SLOTS + 5), 0)
})

test('conecta unas 2 de cada 3 tiradas y devuelve de media alrededor del 97 %, sin llegar nunca al 100 %', () => {
  const rng = semilla(2026)
  const tiradas = 300_000
  const apuesta = 1000
  const saltos = [0, 8, 12]
  // Cuántas veces sale cada combinación de «hace línea o no» y tiradas gratis conseguidas.
  const veces = [0, 1].map(() => saltos.map(() => 0))
  let conectan = 0
  let pagado = 0
  for (let i = 0; i < tiradas; i++) {
    const ev = evaluarTablero(sortearTablero(rng), apuesta, 1)
    if (ev.premio > 0) conectan++
    pagado += ev.premio
    veces[Math.min(1, ev.lineas.length)][saltos.indexOf(tiradasGratis(ev.scatters))]++
  }
  const base = pagado / tiradas / apuesta

  // Lo que vale el bono con n tiradas pendientes y un multiplicador, sin simularlo: un bono suelto varía tanto que
  // harían falta millones de tiradas para medirlo. Se repite hasta que las tiradas que dan más tiradas se estabilizan.
  const maxTiradas = 90
  const valor = Array.from({ length: maxTiradas + 1 }, () => Array<number>(MULTIPLICADOR_MAXIMO_BONO + 1).fill(0))
  for (let vuelta = 0; vuelta < 25; vuelta++) {
    for (let n = 1; n <= maxTiradas; n++) {
      for (let mult = 1; mult <= MULTIPLICADOR_MAXIMO_BONO; mult++) {
        valor[n][mult] = mult * base + veces.reduce((suma, fila, lineas) => suma + fila.reduce((a, v, j) =>
          a + (v / tiradas) * valor[Math.min(maxTiradas, n - 1 + saltos[j])][siguienteMultiplicadorBono(mult, lineas)], 0), 0)
      }
    }
  }
  const bono = saltos.reduce((a, n, j) => a + ((veces[0][j] + veces[1][j]) / tiradas) * valor[n][MULTIPLICADOR_INICIAL_BONO], 0)

  const retorno = base + bono
  const frecuencia = conectan / tiradas
  assert.ok(retorno > 0.95 && retorno < 0.99, `devuelve ${(retorno * 100).toFixed(1)} %`)
  assert.ok(frecuencia > 0.64 && frecuencia < 0.71, `conecta el ${(frecuencia * 100).toFixed(1)} %`)
})
