/** Colores para las bolas de Gridshot y Microshot. Se guardan en el perfil como #rrggbb, así que aquí van en hexadecimal. */
export const COLORES_BOLA = [
  { nombre: 'Rojo', color: '#ff4655' },
  { nombre: 'Naranja', color: '#ff8a1f' },
  { nombre: 'Amarillo', color: '#ffe03d' },
  { nombre: 'Verde', color: '#3ee06a' },
  { nombre: 'Turquesa', color: '#2fe0d6' },
  { nombre: 'Azul', color: '#4aa3ff' },
  { nombre: 'Morado', color: '#b06bff' },
  { nombre: 'Rosa', color: '#ff6fcf' },
  { nombre: 'Blanco', color: '#ffffff' },
] as const

/** El de quien no ha elegido ninguno: el rojo de la web, el de siempre. */
export const COLOR_BOLA_DE_SERIE = COLORES_BOLA[0].color
