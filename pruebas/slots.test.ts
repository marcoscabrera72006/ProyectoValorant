import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MULTIPLICADOR_INICIAL_BONO,
  MULTIPLICADOR_MAXIMO_BONO,
  SIMBOLOS_SLOT,
  describirConexiones,
  evaluarTablero,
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
  assert.equal(describirConexiones(ev), '5 Sova en línea + 4 Sova')
  assert.equal(evaluarTablero(tablero('omen cypher jett sage raze', 'sova sova wild sova sova', 'cypher omen reyna chamber sage'), 100, 3).premio, 1290)
})

test('3 iguales en vertical pagan como 3 en línea, y si salen dos agentes así se cobran los dos', () => {
  const ev = evaluarTablero(
    tablero('jett sova raze omen sage', 'jett cypher sage omen reyna', 'jett chamber cypher omen sova'),
    100,
    1,
  )
  assert.deepEqual(ev.verticales.map((v) => [v.simbolo.id, v.pago]), [['jett', 180], ['omen', 60]])
  assert.equal(ev.premio, 240)
  assert.deepEqual([...ev.celdasGanadoras].sort(), ['0-0', '0-1', '0-2', '3-0', '3-1', '3-2'])
  assert.equal(describirConexiones(ev), '3 Jett en vertical + 3 Omen en vertical')
})

test('el WILD y el scatter no completan una vertical', () => {
  const ev = evaluarTablero(
    tablero('jett wild raze omen sage', 'jett wild sage scatter reyna', 'wild wild cypher omen sova'),
    100,
    1,
  )
  assert.deepEqual(ev.verticales, [])
})

test('se suma todo lo que conecta a la vez, aunque sean agentes distintos', () => {
  const lineas = evaluarTablero(tablero('jett jett jett sage raze', 'omen cypher raze chamber cypher', 'reyna reyna reyna omen sova'), 100, 1)
  assert.deepEqual([lineas.lineas.length, lineas.premio], [2, 180 + 130])
  const grupos = evaluarTablero(tablero('jett sova jett sova raze', 'sova jett omen cypher sova', 'omen reyna sage chamber jett'), 100, 1)
  assert.deepEqual([grupos.grupos.length, grupos.premio], [2, 30 + 80])
  const mezcla = evaluarTablero(tablero('jett sova jett omen raze', 'jett cypher omen raze sova', 'jett reyna sage chamber sova'), 100, 1)
  assert.equal(describirConexiones(mezcla), '3 Jett en vertical + 4 Jett')
  assert.equal(mezcla.premio, 180 + 80)
})

test('3 seguidos en horizontal pagan en cualquier fila y empiecen en el rodillo que empiecen', () => {
  const lineas = (...filas: string[]) =>
    evaluarTablero(tablero(...filas), 100, 1).lineas.map((l) => [l.simbolo.id, l.inicio, l.seguidos, l.pago])
  assert.deepEqual(lineas('omen reyna reyna reyna raze', 'cypher sova jett sage omen', 'sage chamber omen raze cypher'), [['reyna', 1, 3, 130]])
  assert.deepEqual(lineas('omen reyna sova cypher raze', 'cypher sova jett jett jett', 'sage chamber omen raze cypher'), [['jett', 2, 3, 180]])
  assert.deepEqual(lineas('omen reyna sova cypher raze', 'cypher sova jett sage omen', 'sage raze raze wild raze'), [['raze', 1, 4, 380]])
})

test('un WILD entre dos agentes sirve a los dos, y solo con WILD paga como WILD', () => {
  const lineas = (...filas: string[]) =>
    evaluarTablero(tablero(...filas), 100, 1).lineas.map((l) => [l.simbolo.id, l.inicio, l.seguidos])
  const resto = ['cypher chamber jett sage omen', 'sage reyna omen raze cypher']
  assert.deepEqual(lineas('sova sova wild jett jett', ...resto), [['sova', 0, 3], ['jett', 2, 3]])
  assert.deepEqual(lineas('scatter wild wild wild scatter', 'cypher chamber jett sage omen', 'sage reyna omen raze cypher'), [['wild', 1, 3]])
  assert.deepEqual(lineas('wild wild wild wild wild', 'cypher chamber jett sage omen', 'sage reyna omen raze cypher'), [['wild', 0, 5]])
  assert.deepEqual(lineas('scatter wild wild wild raze', 'cypher chamber jett sage omen', 'sage reyna omen raze cypher'), [['raze', 1, 4]])
})

test('las líneas en V solo pagan desde la izquierda y un scatter corta cualquier línea', () => {
  const uve = evaluarTablero(tablero('jett omen sage raze sova', 'cypher jett omen chamber reyna', 'raze sova jett cypher omen'), 100, 1)
  assert.deepEqual(uve.lineas.map((l) => [l.indice, l.pago]), [[3, 180]])
  const derecha = evaluarTablero(tablero('sova omen sage raze jett', 'cypher raze omen jett reyna', 'raze sova jett cypher omen'), 100, 1)
  assert.deepEqual(derecha.lineas, [])
  const cortada = evaluarTablero(tablero('jett jett scatter jett jett', 'cypher raze omen sage reyna', 'raze sova chamber cypher omen'), 100, 1)
  assert.deepEqual([cortada.lineas.length, cortada.premio], [0, 80])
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

test('conecta casi 3 de cada 4 tiradas y devuelve de media alrededor del 97 %, sin llegar nunca al 100 %', () => {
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
  assert.ok(frecuencia > 0.7 && frecuencia < 0.76, `conecta el ${(frecuencia * 100).toFixed(1)} %`)
})
