import type { Asistencia, DB, Hueco, ModoAim, Rango, Rol } from '../types'
import { cierrePendiente } from '../lib/semanaAim'
import { deISO, hoy, lunesDe, sumaDias, uid } from '../lib/util'
import { AGENTES, MAPAS, ROLES } from './juego'
import { RUTINAS, textoRutina } from './rutinas'

/** Datos del modo local. Sin ejemplos solo trae agentes y mapas. Los jugadores son inventados. */
export function ejemplo(conEjemplos: boolean): DB {
  const db: DB = {
    agentes: ROLES.flatMap((rol) => AGENTES[rol].map((nombre) => ({ id: uid(), nombre, rol }))),
    mapas: MAPAS.map((m) => ({ id: uid(), ...m })),
    perfiles: [], diario: [], fallos: [], reacciones: [], comentarios: [], puntuaciones: [], composiciones: [],
    tacticas: [], dominadas: [], disponibilidad: [], eventos: [], asistencias: [], vods: [], partidas: [],
    partida_stats: [], mirillas: [], mirillas_activas: [], puntuaciones_aim: [], dias_aim: [], sesiones_aim: [], sesiones_3d: [], dias_bots: [], aim_semana: [], semanas_aim: [], premios_aim: [],
    rutinas_hechas: [], rutinas_equipo: [], sesiones_rutina: [], objetivos: [], registros_objetivo: [], manual_equipo: [],
  }
  if (!conEjemplos) return db

  const H = hoy()
  const hace = (dias: number, hora = '22:30') => new Date(`${sumaDias(H, -dias)}T${hora}:00`).toISOString()
  const mapa = (n: string) => db.mapas.find((m) => m.nombre === n)!.id

  const gente: [string, Rol, Rol, string[], (number | null), (number | null), (Rango | null)?, (number | null)?, (Rango | null)?][] = [
    ['Levante', 'Duelista', 'Iniciador', ['Jett', 'Raze', 'Waylay', 'Hush'], 800, 0.32, 'Inmortal 1', 84, 'Inmortal 2'],
    ['Caletero', 'Controlador', 'Centinela', ['Omen', 'Clove', 'Viper', 'Miks'], 1600, 0.125, 'Diamante 3', 41, 'Ascendente 1'],
    ['Tortillita', 'Iniciador', 'Controlador', ['Sova', 'Fade', 'Tejo'], 800, 0.2, 'Ascendente 2', 17],
    ['Chicharrón', 'Centinela', 'Controlador', ['Cypher', 'Killjoy', 'Vyse'], 400, 0.7, 'Platino 2', null, 'Diamante 1'],
    ['Bahía', 'Iniciador', 'Duelista', ['Skye', 'Breach', 'Gekko', 'KAY/O'], null, null, 'Oro 3', 62],
    ['Piriñaca', 'Duelista', 'Centinela', ['Neon', 'Reyna', 'Phoenix'], 800, 0.45, 'Plata 1'],
    ['Mojarrita', 'Centinela', 'Iniciador', ['Sage', 'Deadlock', 'Veto', 'Sova'], 800, null],
  ]
  db.perfiles = gente.map(([nombre, rol_principal, rol_secundario, agentes, dpi, sensibilidad, rango = null, rr = null, rango_pico = null], i) => ({
    id: uid(), nombre, riot_id: `${nombre}#DEMO`, rol_principal, rol_secundario, agentes, dpi, sensibilidad, rango, rr, rango_pico, creado: hace(40 - i),
  }))
  db.perfiles[1].agente_main = 'Viper'
  const P = db.perfiles.map((p) => p.id)
  const [lev, cal, tor, chi, bah, pir, moj] = P

  const entrada = (perfil_id: string, dias: number, titulo: string, texto: string, animo: number) => {
    const id = uid()
    db.diario.push({ id, perfil_id, fecha: sumaDias(H, -dias), titulo, texto, animo, publica: true, creado: hace(dias) })
    return id
  }
  const comenta = (objeto_tipo: 'diario' | 'fallo' | 'vod', objeto_id: string, perfil_id: string, dias: number, texto: string, segundo: number | null = null) =>
    db.comentarios.push({ id: uid(), objeto_tipo, objeto_id, perfil_id, texto, segundo, creado: hace(dias, '23:10') })
  const reacciona = (objeto_tipo: 'diario' | 'fallo' | 'vod', objeto_id: string, tipo: string, ...quien: string[]) =>
    quien.forEach((perfil_id) => db.reacciones.push({ id: uid(), objeto_tipo, objeto_id, perfil_id, tipo }))

  const d1 = entrada(cal, 1, 'Los humos de Haven ya salen solos',
    'Hoy he llegado a tiempo a casi todos los smokes de C. Lo que me falta es guardarme uno para el post-plant: dos rondas se nos fueron por eso.', 4)
  const d2 = entrada(lev, 2, 'Entro muy rápido y muy solo',
    'En el scrim me tiré a A tres veces antes de que saliera la flash. Si espero un segundo más, el trade está hecho. Mañana quiero practicar la entrada con Bahía.', 2)
  const d3 = entrada(tor, 4, 'Buen día de dardos',
    'El recon de defensa en Lotus nos dio info casi todas las rondas. Me apunto el lineup en tácticas para que lo tengamos todos.', 5)
  entrada(pir, 6, 'Neon necesita más paciencia', 'Me gusto más cuando juego en segunda línea y entro con la info ya cantada.', 3)
  reacciona('diario', d1, '¡Bien visto!', lev, tor, chi)
  reacciona('diario', d1, 'Crack', bah)
  reacciona('diario', d2, 'Lo practicamos hoy', bah, cal)
  reacciona('diario', d3, 'Crack', lev, cal, moj)
  comenta('diario', d1, chi, 1, 'Si quieres te aviso yo cuando queden 10 segundos y tiras el último.')
  comenta('diario', d2, bah, 2, 'Mañana 20 minutos antes del scrim y lo dejamos fino.')

  const v1 = uid()
  db.vods.push({
    id: v1, titulo: 'Preaim y crosshair placement: vídeo para comentar', url: 'https://www.youtube.com/watch?v=PDScYL-gPsE',
    mapa_id: null, jugadores: [lev, pir], tipo_error: 'Mecánica/Aim',
    notas: 'Vídeo de ejemplo. Aquí irán nuestros clips.', perfil_id: tor, creado: hace(3),
  })
  comenta('vod', v1, tor, 3, 'Fijaos en la altura de la mirilla al doblar la esquina.', 45)
  comenta('vod', v1, lev, 3, 'Esto es justo lo que me pasa entrando a B.', 92)

  /** `hechas`: hace cuántos días se hizo la rutina. `corregido`: hace cuántos se dio por corregido. */
  const fallo = (perfil_id: string, dias: number, r: number, descripcion: string, hechas: number[] = [], corregido: number | null = null, vod_id: string | null = null) => {
    const id = uid()
    const { categoria } = RUTINAS[r]
    db.fallos.push({
      id, perfil_id, fecha: sumaDias(H, -dias), categoria, descripcion, rutina: textoRutina(RUTINAS[r]), vod_id, creado: hace(dias),
      estado: corregido === null ? 'En progreso' : 'Corregido', corregido_en: corregido === null ? null : hace(corregido),
    })
    hechas.forEach((d) => db.rutinas_hechas.push({ id: uid(), perfil_id, fallo_id: id, categoria, fecha: sumaDias(H, -d), creado: hace(d) }))
    return id
  }
  const f1 = fallo(lev, 1, 0, 'Fallé muchos tiros a la cabeza en los duelos de entrada', [0], null, v1)
  fallo(pir, 2, 4, 'No estuve centrado en la segunda parte del scrim', [1])
  fallo(bah, 3, 11, 'Tiré dos flashes sin avisar y cegué a Levante', [2, 1])
  const f4 = fallo(chi, 9, 8, 'Repetí el mismo ángulo en B tres rondas seguidas', [8, 7, 6], 5)
  fallo(lev, 34, 2, 'Disparo sin parar del todo cuando entro a A', [33, 32, 30, 27, 26, 24], 23)
  fallo(lev, 22, 7, 'Entro solo y muero sin trade', [21, 19, 18, 16, 14, 12], 11)
  fallo(lev, 13, 5, 'Me caliento después de perder una ronda ganada', [12, 10, 9, 7, 5, 3, 2])
  fallo(cal, 30, 12, 'Acabo las rondas con los humos sin gastar', [29, 26, 23, 19, 17], 16)
  fallo(cal, 15, 6, 'Me callo en los clutches y nadie sabe qué pasa', [14, 11, 9, 6, 4, 1])
  fallo(tor, 26, 10, 'No me sé ningún lineup en Summit', [25, 24, 20, 18, 13], 12)
  fallo(tor, 10, 9, 'Roto a la primera sin tener información', [9, 6, 3])
  fallo(pir, 20, 3, 'Llego tarde a los flicks', [19, 15])
  fallo(moj, 18, 9, 'Me comen la espalda en los retakes', [17], 13)
  reacciona('fallo', f1, '¡Ánimo!', cal, tor)
  reacciona('fallo', f4, 'Se nota la mejora', cal, lev, bah)
  comenta('fallo', f4, cal, 5, 'Hoy no te han pillado ni una vez. Así sí.')

  const notas: [string, number[]][] = [
    ['Haven', [8, 9, 8, 7, 8, 7, 8]], ['Lotus', [7, 8, 9, 7, 8, 6, 7]], ['Bind', [6, 7, 5, 8, 7, 8, 6]],
    ['Sunset', [8, 6, 7, 7, 6, 8, 7]], ['Abyss', [5, 6, 7, 5, 6, 4, 5]], ['Summit', [6, 5, 5, 6, 7, 6]], ['Corrode', [5, 6, 6, 4]],
  ]
  const textos: Record<string, string> = { Haven: 'Nuestro mapa, sin duda', Lotus: 'Con buena info vamos sobrados', Abyss: 'Me sigo cayendo por mid', Summit: 'Falta soltura con los muros' }
  for (const [m, ns] of notas)
    ns.forEach((nota, i) => db.puntuaciones.push({ id: uid(), mapa_id: mapa(m), perfil_id: P[i], nota, comentario: i === 0 ? textos[m] ?? '' : '' }))

  const compo = (m: string, nombre: string, huecos: [string, string][], n: string) =>
    db.composiciones.push({ id: uid(), mapa_id: mapa(m), nombre, notas: n, creado: hace(10), huecos: huecos.map(([agente, perfil_id]): Hueco => ({ agente, perfil_id })) })
  compo('Haven', 'La de siempre', [['Jett', lev], ['Omen', cal], ['Sova', tor], ['Cypher', chi], ['Breach', bah]], 'Cypher ancla C. Sova y Breach juegan juntos en A.')
  compo('Lotus', 'Doble iniciador', [['Raze', lev], ['Viper', cal], ['Fade', tor], ['Killjoy', chi], ['Skye', bah]], 'Killjoy sola en C y rotamos con la info de Fade.')
  compo('Bind', 'A lo loco', [['Neon', pir], ['Clove', cal], ['Gekko', bah], ['Deadlock', moj], ['Raze', lev]], 'Doble duelista para entrar rápido por cortos.')

  const tactica = (m: string, lado: 'Ataque' | 'Defensa', tipo: 'Default' | 'Execute' | 'Pistol' | 'Retake' | 'Anti-Eco', titulo: string, descripcion: string, claves: string, ...sabe: string[]) => {
    const id = uid()
    db.tacticas.push({ id, mapa_id: mapa(m), lado, tipo, titulo, descripcion, claves, creado: hace(8) })
    sabe.forEach((perfil_id) => db.dominadas.push({ id: uid(), tactica_id: id, perfil_id }))
  }
  tactica('Haven', 'Ataque', 'Default', 'Abrir 1-2-2', 'Uno en C Long, dos en Garage y dos en A Lobby. Sacamos info 30 segundos y decidimos.', 'Nadie pelea solo\nOmen se guarda un humo\nSpike siempre en medio', lev, cal, tor, chi)
  tactica('Haven', 'Ataque', 'Execute', 'C rápido con Breach', 'Humo en CT y Garage, dardo a C, stun de Breach y entra Jett con dash.', 'Flash "en 3, 2, 1"\nPlantar para Long', lev, bah)
  tactica('Haven', 'Defensa', 'Retake', 'Retake de A en dos tiempos', 'Esperamos a ser cuatro. Dardo desde Heaven, humo en Short y entramos a la vez por CT y Heaven.', 'Prohibido entrar de uno en uno', cal, tor)
  tactica('Haven', 'Defensa', 'Pistol', 'Tres en A', 'Apretamos A con tres y Cypher canta C con la cámara.', 'Si no hay info en 20 s, rota uno', chi)
  tactica('Lotus', 'Defensa', 'Default', '2-1-2 con Fade agresiva', 'Fade saca info de C al empezar y rota a B. Killjoy ancla.', 'Romper la pared solo si vamos a entrar', tor, chi, cal)
  tactica('Lotus', 'Ataque', 'Anti-Eco', 'Todos juntos y de lejos', 'Avanzamos cinco por A Main, sin regalar duelos cortos.', 'Rifles a distancia\nNadie corre', lev, cal, tor, bah, chi, pir, moj)
  tactica('Bind', 'Ataque', 'Execute', 'Falso A, entrada por B', 'Ruido y utilidad en A Short; teleport y entramos por B Long con humo en CT.', 'El teleport suena: hay que ir rápido', cal, pir)

  const lunes = lunesDe(H)
  const patron = [
    ['0-Noche', '1-Noche', '2-Noche', '3-Noche', '4-Noche', '5-Tarde', '5-Noche', '6-Tarde'],
    ['0-Noche', '2-Noche', '3-Noche', '4-Late', '5-Noche', '6-Tarde', '6-Noche'],
    ['1-Tarde', '1-Noche', '2-Noche', '3-Noche', '5-Tarde', '5-Noche', '6-Tarde'],
    ['0-Noche', '2-Noche', '3-Noche', '4-Noche', '5-Noche', '5-Late', '6-Noche'],
    ['1-Noche', '2-Noche', '3-Noche', '5-Tarde', '5-Noche', '6-Tarde', '6-Noche'],
    ['0-Tarde', '2-Tarde', '3-Tarde', '4-Late', '5-Noche', '5-Late', '6-Tarde'],
    ['0-Noche', '1-Noche', '3-Noche', '4-Noche', '6-Tarde', '6-Noche'],
  ]
  for (const semana of [lunes, sumaDias(lunes, 7)])
    P.forEach((perfil_id, i) => db.disponibilidad.push({ id: uid(), perfil_id, semana, huecos: patron[i] }))

  const evento = (dias: number, hora: string, tipo: DB['eventos'][number]['tipo'], titulo: string, m: string | null, foco: string, rsvp: (Asistencia | null)[]) => {
    const id = uid()
    db.eventos.push({ id, tipo, titulo, fecha: sumaDias(H, dias), hora, mapa_id: m && mapa(m), foco })
    rsvp.forEach((estado, i) => estado && db.asistencias.push({ id: uid(), evento_id: id, perfil_id: P[i], estado }))
  }
  evento(1, '21:30', 'Scrim', 'Scrim contra Los Boquerones', 'Haven', 'Probar el execute de C y no entrar de uno en uno', ['Voy', 'Voy', 'Voy', 'Voy', 'Voy', 'En duda', 'No puedo'])
  evento(3, '20:00', 'Repaso de VODs', 'Repaso del scrim', 'Haven', 'Mirar las rondas con ventaja que perdimos', ['Voy', 'Voy', 'En duda', null, 'Voy', null, null])
  evento(5, '22:00', 'Entrenamiento', 'Lineups y muros de Summit', 'Summit', 'Aprender los tres interruptores y dos lineups por site', ['Voy', null, 'Voy', null, null, null, 'Voy'])
  evento(-2, '21:30', 'Scrim', 'Scrim contra La Tacita', 'Bind', 'Default de ataque', ['Voy', 'Voy', 'Voy', 'Voy', 'Voy', null, null])

  const partida = (dias: number, rival: string, m: string, tipo: 'Scrim' | 'Ranked' | 'Torneo', favor: number, contra: number, stats: [string, string, number, number, number][], n = '') => {
    const id = uid()
    db.partidas.push({ id, fecha: sumaDias(H, -dias), rival, mapa_id: mapa(m), tipo, favor, contra, ot: favor >= 12 && contra >= 12, notas: n, creado: hace(dias) })
    stats.forEach(([perfil_id, agente, k, d, a]) => db.partida_stats.push({ id: uid(), partida_id: id, perfil_id, agente, k, d, a }))
  }
  partida(2, 'La Tacita', 'Bind', 'Scrim', 9, 13, [[lev, 'Raze', 15, 18, 4], [cal, 'Clove', 14, 16, 7], [pir, 'Neon', 17, 17, 3], [bah, 'Gekko', 11, 16, 9], [moj, 'Deadlock', 10, 15, 5]], 'Nos costó mucho recuperar B.')
  partida(4, 'Los Boquerones', 'Haven', 'Scrim', 13, 9, [[lev, 'Jett', 22, 14, 4], [cal, 'Omen', 16, 13, 9], [tor, 'Sova', 17, 14, 11], [chi, 'Cypher', 14, 12, 5], [bah, 'Breach', 12, 15, 14]], 'Muy buenos retakes en A.')
  partida(5, 'Ranked', 'Lotus', 'Ranked', 13, 7, [[lev, 'Raze', 19, 11, 5], [cal, 'Viper', 14, 12, 6], [tor, 'Fade', 18, 10, 10], [chi, 'Killjoy', 13, 11, 4], [bah, 'Skye', 11, 12, 12]])
  partida(8, 'Peña Carranza', 'Sunset', 'Torneo', 14, 12, [[lev, 'Jett', 24, 19, 3], [cal, 'Omen', 17, 18, 10], [tor, 'Sova', 16, 18, 9], [chi, 'Cypher', 18, 16, 6], [pir, 'Neon', 20, 20, 5]], 'Prórroga de infarto.')
  partida(11, 'Ranked', 'Haven', 'Ranked', 13, 10, [[lev, 'Jett', 20, 15, 6], [cal, 'Omen', 13, 14, 8], [tor, 'Sova', 15, 15, 9], [moj, 'Sage', 12, 14, 8], [bah, 'Breach', 14, 15, 11]])
  partida(13, 'Los Boquerones', 'Abyss', 'Scrim', 6, 13, [[lev, 'Jett', 12, 17, 2], [cal, 'Omen', 10, 16, 5], [tor, 'Sova', 11, 16, 6], [chi, 'Cypher', 9, 15, 3], [pir, 'Reyna', 13, 17, 1]])

  // Códigos publicados por jugadores profesionales (PCGamesN).
  // La última lleva apuntada otra sensibilidad que la del perfil, como si fuera de antes de cambiarla.
  const mira = (perfil_id: string, nombre: string, codigo: string, sensibilidad: number | null, dpi: number | null, n: string) =>
    db.mirillas.push({ id: uid(), perfil_id, nombre, codigo, sensibilidad, dpi, notas: n, creado: hace(20) })
  mira(lev, 'La de Cryocells', '0;P;h;0;0l;4;0o;0;0a;1;0f;0;1b;0', null, null, 'Cruz pequeña y estática')
  mira(cal, 'La de Asuna', '0;P;o;1;0t;1;0l;2;0a;1;0f;0;1b;0', null, null, 'Muy finita, no tapa nada')
  mira(tor, 'La de MaKo', '0;s;1;P;c;1;o;1;f;0;0l;4;0a;1;0f;0;1b;0', 0.4, 400, 'Verde, se ve bien en todos los mapas')

  // Partidas de aim. Los puntos salen de la misma cuenta que en el juego: ver `disparar` en lib/aim.ts.
  // `dia` va de 0 (lunes) a 6. Los de esta semana que aún no han llegado se quedan en hoy.
  const hoyEs = (deISO(H).getDay() + 6) % 7
  const aim = (perfil_id: string, semanasAtras: number, dia: number, modo: ModoAim, puntos: number, aciertos: number, fallos: number, sensibilidad: number) => {
    const fecha = sumaDias(lunes, (semanasAtras ? dia : Math.min(dia, hoyEs)) - 7 * semanasAtras)
    db.puntuaciones_aim.push({
      id: uid(), perfil_id, modo, puntos, precision: Math.round((1000 * aciertos) / (aciertos + fallos)) / 10, aciertos, fallos, sensibilidad,
      creado: new Date(Math.min(Date.now() - 60e3, Date.parse(`${fecha}T21:05:00`))).toISOString(),
    })
  }
  aim(lev, 0, 0, 'Gridshot', 12375, 102, 9, 0.32)
  aim(lev, 0, 1, 'Microshot', 6900, 70, 15, 0.32)
  aim(cal, 0, 0, 'Gridshot', 10075, 78, 5, 0.125)
  aim(cal, 0, 1, 'Microshot', 8750, 67, 4, 0.125)
  aim(pir, 0, 1, 'Gridshot', 10895, 99, 13, 0.45)
  aim(lev, 1, 1, 'Gridshot', 10355, 95, 13, 0.32)
  aim(lev, 1, 3, 'Gridshot', 9860, 92, 14, 0.32)
  aim(lev, 1, 5, 'Microshot', 6420, 64, 13, 0.32)
  aim(tor, 1, 2, 'Gridshot', 10325, 84, 7, 0.2)
  aim(tor, 1, 2, 'Microshot', 6790, 60, 7, 0.2)
  aim(cal, 1, 0, 'Gridshot', 9480, 75, 6, 0.125)
  aim(cal, 1, 4, 'Microshot', 5910, 52, 6, 0.125)
  aim(moj, 1, 3, 'Gridshot', 7125, 71, 14, 0.5)
  aim(cal, 2, 0, 'Gridshot', 9120, 73, 7, 0.125)
  aim(cal, 2, 2, 'Microshot', 7940, 63, 5, 0.125)
  aim(cal, 2, 5, 'Gridshot', 8890, 72, 8, 0.125)
  aim(lev, 2, 3, 'Gridshot', 9640, 90, 14, 0.32)
  aim(pir, 2, 1, 'Gridshot', 8015, 80, 17, 0.45)

  // Las semanas ya acabadas, cerradas. Lo de la última está sin reclamar; lo de antes, ya puesto.
  const { semanas, premios } = cierrePendiente(db.puntuaciones_aim, [])
  db.semanas_aim = semanas
  db.premios_aim = premios.map((p) => ({ ...p, reclamado: p.semana < sumaDias(lunes, -7) ? hace(6) : null }))
  Object.assign(db.perfiles[1], { marco: 'marco-campeon', titulo: 'titulo-campeon', insignia: 'insignia-constancia' })
  Object.assign(db.perfiles[5], { marco: 'marco-podio' })

  // Rutinas del equipo y sesiones de ejemplo.
  const rPre = uid()
  const ej1 = 'ej-bots-dif'
  const ej2 = 'ej-50-strafe'
  const ej3 = 'ej-dm'
  db.rutinas_equipo.push({
    id: rPre, nombre: 'Pre-scrim Er Melo', categoria: 'Mecánica/Aim',
    pasos: 'Bloque rápido antes de entrar a scrim: 30 bots en Difícil, 50 bots con strafe y 1 Deathmatch.',
    minutos: 20, tiene_marca: true, unidad: '', direccion: 'mayor',
    ejercicios: [
      { id: ej1, nombre: '30 bots en Difícil', unidad: 'bots', direccion: 'mayor', objetivo: 18, origen_id: 'base-bots-dificil' },
      { id: ej2, nombre: '50 bots con strafe', unidad: 's', direccion: 'menor', objetivo: 52, origen_id: 'base-50-bots-strafe' },
      { id: ej3, nombre: 'Deathmatch', unidad: 'bajas', direccion: 'mayor', objetivo: 32, origen_id: 'base-deathmatch' },
    ],
    creado_por: cal, creado: hace(12),
  })
  const sesion = (
    perfil_id: string, dias: number, rutina_id: string | null, nombre_rutina: string,
    minutos: number | null, marca: number | null, unidad = '', direccion: 'mayor' | 'menor' = 'mayor', notas = '',
    marcas?: Record<string, number>,
  ) => db.sesiones_rutina.push({
    id: uid(), perfil_id, rutina_id, nombre_rutina, fecha: sumaDias(H, -dias),
    minutos, marca, unidad, direccion, marcas, notas, creado: hace(dias, '20:40'),
  })
  sesion(lev, 0, 'base-bots-dificil', '30 bots en Difícil', 10, 19, 'bots', 'mayor', 'Récord personal con Vandal')
  sesion(pir, 1, 'base-bots-dificil', '30 bots en Difícil', 10, 17, 'bots', 'mayor', 'Me faltaron dos al final')
  sesion(cal, 1, 'base-bots-dificil', '30 bots en Difícil', 10, 15, 'bots', 'mayor')
  sesion(lev, 1, 'base-100-bots', '100 bots con strafe', 8, 94, 's', 'menor', 'Parando bien antes de tirar')
  sesion(tor, 0, 'base-100-bots', '100 bots con strafe', 9, 102, 's', 'menor')
  sesion(lev, 0, rPre, 'Pre-scrim Er Melo', 20, null, '', 'mayor', 'Fino antes del scrim', { [ej1]: 21, [ej2]: 49, [ej3]: 37 })
  sesion(cal, 0, rPre, 'Pre-scrim Er Melo', 20, null, '', 'mayor', 'Listo para el scrim', { [ej1]: 16, [ej2]: 54, [ej3]: 32 })
  sesion(tor, 2, rPre, 'Pre-scrim Er Melo', 20, null, '', 'mayor', '', { [ej1]: 17, [ej2]: 52, [ej3]: 34 })
  sesion(bah, 1, 'base-deathmatch', 'Deathmatch', 10, 34, 'bajas', 'mayor', 'Buen calentamiento con Vandal')

  // Objetivos cuantificables en Ranked y Scrim de ejemplo.
  const obj1 = uid()
  db.objetivos.push({
    id: obj1, perfil_id: lev, propuesto_por: null, ambito: 'Ranked', modo: 'partidas',
    metrica: 'hs', titulo: 'Subir porcentaje de Headshot', unidad: '%', direccion: 'mayor',
    valor_meta: 24, partidas_meta: 5, rango_ref: 'Inmortal 1', estado: 'Activo',
    notas: 'Tomarse media décima más antes del primer tiro en duelos medios.', creado: hace(5),
  })
  const reg = (objetivo_id: string, perfil_id: string, dias: number, ambito: 'Ranked' | 'Scrim', valor: number, nota = '') =>
    db.registros_objetivo.push({ id: uid(), objetivo_id, perfil_id, fecha: sumaDias(H, -dias), ambito, valor, nota, creado: hace(dias, '23:15') })
  reg(obj1, lev, 4, 'Ranked', 26, 'Jett en Haven, muy fino')
  reg(obj1, lev, 3, 'Ranked', 21, 'Mucho spray en B')
  reg(obj1, lev, 2, 'Ranked', 25, 'Buen preaim en Lotus')
  reg(obj1, lev, 1, 'Ranked', 28, 'Partidazo con Vandal')

  const obj2 = uid()
  db.objetivos.push({
    id: obj2, perfil_id: tor, propuesto_por: cal, ambito: 'Scrim', modo: 'media',
    metrica: 'apr', titulo: 'Asistencias por ronda con iniciador', unidad: 'asist/ronda', direccion: 'mayor',
    valor_meta: 0.35, partidas_meta: 4, rango_ref: 'Ascendente 2', estado: 'Activo',
    notas: 'Cantar dardos y flashes antes de que entre Levante.', creado: hace(4),
  })
  reg(obj2, tor, 3, 'Scrim', 0.41, '8 asistencias en 19 rondas')
  reg(obj2, tor, 2, 'Scrim', 0.32, 'Nos costó coordinar en Bind')
  reg(obj2, tor, 1, 'Scrim', 0.45, '10 asistencias en Haven')

  const obj3 = uid()
  db.objetivos.push({
    id: obj3, perfil_id: cal, propuesto_por: null, ambito: 'Ambos', modo: 'partidas',
    metrica: 'dpr', titulo: 'Morir menos rondas como controlador', unidad: 'muertes/ronda', direccion: 'menor',
    valor_meta: 0.65, partidas_meta: 4, rango_ref: 'Diamante 3', estado: 'Activo',
    notas: 'No pelear primeros duelos si quedan humos pendientes.', creado: hace(3),
  })
  reg(obj3, cal, 2, 'Scrim', 0.59, '13 muertes en 22 rondas')
  reg(obj3, cal, 1, 'Ranked', 0.62, 'Muy disciplinado en post-plant')

  // Manual del equipo de ejemplo (comms y protocolo de reset).
  db.manual_equipo.push({
    id: 'principal',
    jerarquia_voz:
      '• Pre-ronda (0–10 s): solo habla el IGL para cantar el plan base.\n• Mid-round: el iniciador/centinela canta info corta (número + zona + utilidad rival) y el IGL decide rotación.\n• Clutch (1vX): silencio absoluto tras dar la última posición y vida.',
    protocolo_reset:
      '1. Al perder 3 rondas seguidas, se pide Timeout sin esperar.\n2. 15 s de silencio para soltar la ronda anterior (prohibido señalar fallos pasados).\n3. El IGL canta 1 jugada sencilla de confort para la siguiente ronda (ej. Default limpio o Execute conocido).',
    actualizado: hace(5),
  })
  return db
}
