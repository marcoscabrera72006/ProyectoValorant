export interface Nivel {
  nombre: string
  emoji: string
  /** Color del rango, como texto: el emblema y la barra lo toman con `bg-current`. */
  tono: string
  frase: string
  /** XP total con la que se llega. */
  xp: number
}

/** Rangos de entreno, de menos a más. No tienen nada que ver con el rango competitivo de Valorant. */
export const NIVELES: readonly Nivel[] = [
  { nombre: 'Guiri en Chanclas', emoji: '🧳', tono: 'text-nivel-1', xp: 0, frase: 'Acabas de llegar y ya te has quemado los hombros.' },
  { nombre: 'Camarón sin Freír', emoji: '🍤', tono: 'text-nivel-2', xp: 50, frase: 'Hay materia prima. Falta sartén.' },
  { nombre: 'Cartucho de Pescaíto', emoji: '🐟', tono: 'text-nivel-3', xp: 200, frase: 'Vas cogiendo color: crujiente por fuera y con aim por dentro.' },
  { nombre: 'Al Liquindoi', emoji: '👀', tono: 'text-nivel-4', xp: 500, frase: 'Atento a todo. Ya no te pillan ni por la espalda, pisha.' },
  { nombre: 'Fijo en La Caleta', emoji: '🏖️', tono: 'text-nivel-5', xp: 1000, frase: 'No faltas un día. Ya tienes sitio guardado pa la toalla.' },
  { nombre: 'Chirigotero del Falla', emoji: '🎭', tono: 'text-nivel-6', xp: 2000, frase: 'Entras al site cantando y el rival te pide el bis.' },
  { nombre: 'Levante Fuerza 8', emoji: '🌪️', tono: 'text-nivel-7', xp: 3500, frase: 'Cuando pasas tú por A, vuelan hasta las sombrillas.' },
  { nombre: 'Er Melo en Persona', emoji: '👑', tono: 'text-nivel-8', xp: 5500, frase: 'Un bastinazo. Ahora son los guiris los que te piden la foto.' },
]

export type FuenteXP = 'rutinas' | 'objetivos' | 'corregidos' | 'equipo' | 'aim' | 'apuntados' | 'constancia'

/** Lo que vale cada cosa y cuántas cuentan al día. Los topes evitan subir a base de repetir clics. */
export const XP = {
  rutina: 20, rutinasDia: 3,
  registroObjetivo: 10, registrosObjetivoDia: 3,
  objetivoSuperado: 40, objetivosSuperadosDia: 2,
  corregido: 10, corregidoTrabajado: 40, diasTrabajado: 2, corregidosDia: 2,
  equipo: 25, equipoDia: 1, minimoEquipo: 2,
  // Tope compartido entre Gridshot, Microshot, Trigger y Flicks: cuentan las tres mejores del día.
  aim: 5, aimDia: 3, meritoAim: 2, recordAim: 4,
  apuntado: 5, apuntadosDia: 2,
} as const
/** Premio por días entrenados en una semana. Solo se cobra el mayor que se alcance. */
export const CONSTANCIA = [{ dias: 5, xp: 100 }, { dias: 3, xp: 50 }] as const

export const REGLAS_XP: readonly { fuente: FuenteXP; que: string; valor: string; detalle: string }[] = [
  { fuente: 'rutinas', que: 'Completar una rutina', valor: `${XP.rutina} XP`, detalle: `Rutinas de práctica o de un fallo. Hasta ${XP.rutinasDia} al día.` },
  { fuente: 'objetivos', que: 'Cumplir objetivos en partida', valor: `${XP.registroObjetivo} / ${XP.objetivoSuperado} XP`, detalle: `${XP.registroObjetivo} XP por partida cumpliendo meta (máx. ${XP.registrosObjetivoDia}/día) y ${XP.objetivoSuperado} XP al superar un objetivo.` },
  {
    fuente: 'corregidos', que: 'Corregir un fallo', valor: `${XP.corregidoTrabajado} XP`,
    detalle: `Si hiciste su rutina ${XP.diasTrabajado} días o más; si no, ${XP.corregido} XP. Hasta ${XP.corregidosDia} al día.`,
  },
  { fuente: 'equipo', que: 'Entrenar con el equipo', valor: `${XP.equipo} XP`, detalle: 'Scrim, entrenamiento o repaso de VODs del calendario con tu «Voy» y el de alguien más, ya pasado.' },
  {
    fuente: 'aim', que: 'Sesión de aim de 60 s', valor: `${XP.aim} XP`,
    detalle: `Cuentan las ${XP.aimDia} mejores del día. En Trigger, Flicks y el pre-aim 3D, ${XP.meritoAim} XP más por cada meta. En Trigger y Flicks, ${XP.recordAim} por récord personal.`,
  },
  { fuente: 'apuntados', que: 'Apuntar un fallo', valor: `${XP.apuntado} XP`, detalle: `Hasta ${XP.apuntadosDia} al día.` },
  {
    fuente: 'constancia', que: 'Ser constante', valor: `${CONSTANCIA[1].xp} XP`,
    detalle: `Cada semana que entrenas ${CONSTANCIA[1].dias} días. Si llegas a ${CONSTANCIA[0].dias}, son ${CONSTANCIA[0].xp}.`,
  },
]
