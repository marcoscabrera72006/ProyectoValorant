import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MIRILLAS_PRESET } from '../src/data/mirillasPreset'
import { MIRILLAS_PRO } from '../src/data/mirillasPro'
import { dibujoMirilla, parseValorantCrosshair, type ConfigMirilla } from '../src/lib/mirilla'

function leer(codigo: string): ConfigMirilla {
  const r = parseValorantCrosshair(codigo)
  assert.ok(r.ok, r.ok ? '' : r.error)
  return r.config
}
function error(codigo: string): string {
  const r = parseValorantCrosshair(codigo)
  assert.equal(r.ok, false, `Debería fallar: ${codigo}`)
  return r.ok ? '' : r.error
}
/** Como lo publica ProSettings: opacidad / largo / grosor / separación. */
const cuatro = (l: ConfigMirilla['interiores']) => (l.activas ? [l.opacidad, l.largoH, l.grosor, l.separacion] : null)

// Lo que se espera sale de los ajustes que publica ProSettings de cada jugador, no de este mismo lector.
test('códigos reales con los ajustes publicados', () => {
  const aimdll = leer('0;P;c;1;o;1;0t;1;0l;4;0o;1;0a;1;0f;0;1b;0')
  assert.equal(aimdll.color, '#00ff00')
  assert.deepEqual(cuatro(aimdll.interiores), [1, 4, 1, 1])
  assert.equal(aimdll.exteriores.activas, false)
  assert.equal(aimdll.contorno, true)
  assert.equal(aimdll.punto, false)

  const jinggg = leer('0;s;1;P;c;5;o;1;f;0;m;1;0t;3;0l;0;0v;1;0g;1;0o;0;0a;1;0f;0;1t;1;1l;4;1g;1;1o;0;1a;1;1m;0;1f;0;S;c;5;o;1')
  assert.equal(jinggg.color, '#00ffff')
  assert.deepEqual(cuatro(jinggg.interiores), [1, 0, 3, 0])
  assert.equal(jinggg.interiores.largoV, 1, 'con el largo suelto, el vertical es el suyo')
  assert.deepEqual(cuatro(jinggg.exteriores), [1, 4, 1, 0])
  assert.equal(jinggg.exteriores.largoV, 2, 'suelto y sin escribir: el de serie')

  const nats = leer('0;P;c;1;o;1.000;0a;1.000;0l;2;0t;1;0o;2;0f;0;1b;0')
  assert.deepEqual(cuatro(nats.interiores), [1, 2, 1, 2])
})

test('un color personalizado abandonado no cuenta', () => {
  for (const jugador of ['MiniBoo', 'Meteor', 'f0rsakeN']) {
    const { codigo } = MIRILLAS_PRO.find((m) => m.jugador === jugador)!
    assert.equal(leer(codigo).color, jugador === 'MiniBoo' ? '#ff0000' : '#ffffff', jugador)
  }
  assert.equal(leer('0;P;c;8;u;12AB9FFF').color, '#12ab9f')
  assert.equal(leer('0;P;c;8;u;000000FF;h;0;b;1').color, '#000000')
  assert.equal(leer('0;P;c;8;u;12AB9F').color, '#12ab9f', 'también sin opacidad')
})

test('el largo vertical solo cuenta si está suelto', () => {
  assert.equal(leer('0;P;0l;4;0v;9').interiores.largoV, 4)
  assert.equal(leer('0;P;0l;4;0v;9;0g;1').interiores.largoV, 9)
})

test('lo que falta vale lo de serie, y lo que se pasa se queda en el tope', () => {
  const serie = leer('0')
  assert.deepEqual(serie, leer('0;P'))
  assert.equal(serie.color, '#ffffff')
  assert.deepEqual(cuatro(serie.interiores), [0.8, 6, 2, 3])
  assert.deepEqual(cuatro(serie.exteriores), [0.35, 2, 2, 10])
  const pasada = leer('0;P;0l;900;0a;5;0t;-4;z;99;d;1;c;42')
  assert.deepEqual([pasada.interiores.largoH, pasada.interiores.opacidad, pasada.interiores.grosor, pasada.puntoGrosor], [20, 1, 0, 6])
  assert.equal(pasada.color, '#ffffff')
})

test('variantes que se copian mal pero se entienden', () => {
  const bueno = '0;P;c;1;0l;4'
  for (const v of [`  ${bueno}\n`, `"${bueno}"`, `${bueno};`, '0; P; c; 1; 0l; 4', '0;P;c;1;0l;4;k;7'])
    assert.deepEqual(leer(v), leer(bueno), v)
  const r = parseValorantCrosshair(`  "${bueno};" `)
  assert.equal(r.ok && r.codigo, bueno, 'se guarda limpio')
})

test('códigos rotos: mensaje en español y sin excepciones', () => {
  assert.match(error(''), /Pega el código/)
  assert.match(error('hola'), /no es un código/)
  assert.match(error('1;P;c;1'), /versión/)
  assert.match(error('0;P;c'), /incompleto.*«c»/)
  assert.match(error('0;P;c;P;0l;4'), /incompleto/)
  assert.match(error('0;P;0l;abc'), /tendría que ser un número/)
  assert.match(error('0;P;0l;1e3'), /tendría que ser un número/)
  assert.match(error('0;P;c;8;u;ZZZ'), /no es un color/)
  assert.match(error('0;P;<script>;1'), /no es un ajuste/)
  assert.match(error('0;P;c;1;S;s;nada'), /tendría que ser un número/)
  assert.match(error(`0;P;${'c;1;'.repeat(400)}`), /demasiado largo/)
})

test('todas las de la web se leen y se dibujan', () => {
  for (const { codigo } of [...MIRILLAS_PRO, ...MIRILLAS_PRESET]) {
    const { capas, alcance } = dibujoMirilla(leer(codigo), 1)
    assert.ok(capas.length > 0 && alcance > 0, codigo)
    for (const c of capas) assert.doesNotMatch(c.trazado, /NaN|undefined|\./, 'píxeles enteros')
  }
  assert.equal(new Set(MIRILLAS_PRESET.map((p) => p.clave)).size, MIRILLAS_PRESET.length)
  assert.deepEqual(MIRILLAS_PRESET.map((p) => p.nombre), ['Cruz fina Vandal', 'Cruz abierta Phantom', 'Punto preciso', 'Cuadrada', 'Círculo hueco'])
})

test('medidas del dibujo', () => {
  const { capas, alcance } = dibujoMirilla(leer('0;P;c;1;h;0;0t;2;0l;4;0o;3;0a;1;1b;0'), 1)
  assert.equal(capas.length, 1)
  assert.equal(capas[0].trazado, 'M-7 -1h4v2h-4zM3 -1h4v2h-4zM-1 -7h2v4h-2zM-1 3h2v4h-2z')
  assert.equal(alcance, 7)
  const doble = dibujoMirilla(leer('0;P;c;1;h;0;0t;2;0l;4;0o;3;0a;1;1b;0'), 2)
  assert.equal(doble.alcance, 14)
  assert.equal(dibujoMirilla(leer('0;P;h;1;t;2;o;1;0b;0;1b;0;d;1;z;2'), 1).alcance, 3, 'el contorno cuenta')
  assert.deepEqual(dibujoMirilla(leer('0;P;0b;0;1b;0'), 1), { capas: [], alcance: 0 }, 'una mirilla sin nada no falla')
})
