/** Captura del ratón (Pointer Lock) para el calentamiento de aim. */

/** Los móviles no tienen ratón que capturar, y algunos ni siquiera tienen la función. */
export const sePuedeCapturar = () =>
  'requestPointerLock' in HTMLElement.prototype && matchMedia('(any-pointer: fine)').matches

function pedir(el: HTMLElement, opciones?: PointerLockOptions): Promise<void> {
  return new Promise((ok, mal) => {
    // Los navegadores antiguos no devuelven una promesa: solo avisan con eventos.
    const promesa = el.requestPointerLock(opciones) as Promise<void> | undefined
    if (promesa) { promesa.then(ok, mal); return }
    const control = new AbortController()
    const { signal } = control
    document.addEventListener('pointerlockchange', () => { control.abort(); ok() }, { signal })
    document.addEventListener('pointerlockerror', () => { control.abort(); mal(new Error('Captura rechazada')) }, { signal })
  })
}

/**
 * Hay que llamarla justo después de un clic. Devuelve true si el movimiento llega directo del ratón,
 * sin la velocidad ni la aceleración de Windows, que es como lo lee Valorant.
 */
export async function capturarRaton(el: HTMLElement): Promise<boolean> {
  // Un navegador que no conoce la opción la ignora sin avisar. Si nadie la lee, es que no la conoce.
  let conocida = false
  try {
    await pedir(el, { get unadjustedMovement() { conocida = true; return true } })
    return conocida
  } catch (e) {
    if ((e as DOMException).name !== 'NotSupportedError') throw e
    await pedir(el)
    return false
  }
}

/**
 * Sin lectura directa, el movimiento llega en píxeles de la web y no en pasos del ratón: con la
 * pantalla de Windows al 150 % se queda en dos tercios y todo va más lento. Esto lo deshace.
 * El zoom de la página no cuenta, y a pantalla completa es justo outerWidth / innerWidth.
 */
export function escalaMovimiento(): number {
  // En Mac el sistema ya mueve el puntero en píxeles de la web.
  if (/Mac/.test(navigator.userAgent)) return 1
  return document.fullscreenElement ? (devicePixelRatio * innerWidth) / outerWidth : devicePixelRatio
}
