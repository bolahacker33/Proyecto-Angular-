/** Butacas por fila en todas las salas (el mismo valor que usa la API). */
export const ASIENTOS_POR_FILA = 10;

/** Letras de las filas, en orden: la A es la fila más cercana a la pantalla. */
const LETRAS_FILAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Una fila del mapa de la sala. */
export interface FilaButacas {
  letra: string;
  butacas: string[];
}

/**
 * Genera las filas de una sala a partir de su capacidad.
 * @param {number} capacidad - Número de butacas de la sala.
 * @returns {FilaButacas[]} Por ejemplo, 50 butacas son las filas A a E: A1…A10, B1…B10…
 */
export function generarFilas(capacidad: number): FilaButacas[] {
  const numFilas = Math.ceil(capacidad / ASIENTOS_POR_FILA);
  return Array.from({ length: numFilas }, (_, i) => {
    const letra = LETRAS_FILAS.slice(i, i + 1);
    const enEstaFila = Math.min(ASIENTOS_POR_FILA, capacidad - i * ASIENTOS_POR_FILA);
    return {
      letra,
      butacas: Array.from({ length: enEstaFila }, (_, j) => `${letra}${j + 1}`),
    };
  });
}

/**
 * Ordena las butacas por fila y número (A2 va antes que A10).
 * @param {string[]} butacas - Butacas sin ordenar.
 * @returns {string[]} Un array nuevo ordenado.
 */
export function ordenarButacas(butacas: string[]): string[] {
  return [...butacas].sort(
    (a, b) =>
      LETRAS_FILAS.indexOf(a.slice(0, 1)) - LETRAS_FILAS.indexOf(b.slice(0, 1)) ||
      Number(a.slice(1)) - Number(b.slice(1)),
  );
}
