/** Butacas por fila en todas las salas (el mismo valor que usa la API). */
export const ASIENTOS_POR_FILA = 10;

/** Una fila del mapa de la sala. */
export interface FilaButacas {
  letra: string;
  butacas: string[];
}

/**
 * Genera las filas de una sala a partir de su capacidad.
 * Por ejemplo, 50 butacas son las filas A a E, con las butacas A1…A10, B1…B10…
 */
export function generarFilas(capacidad: number): FilaButacas[] {
  const numFilas = Math.ceil(capacidad / ASIENTOS_POR_FILA);
  return Array.from({ length: numFilas }, (_, i) => {
    const letra = String.fromCharCode(65 + i);
    const enEstaFila = Math.min(ASIENTOS_POR_FILA, capacidad - i * ASIENTOS_POR_FILA);
    return {
      letra,
      butacas: Array.from({ length: enEstaFila }, (_, j) => `${letra}${j + 1}`),
    };
  });
}

/** Ordena las butacas por fila y número (A2 va antes que A10). */
export function ordenarButacas(butacas: string[]): string[] {
  return [...butacas].sort(
    (a, b) => a.charCodeAt(0) - b.charCodeAt(0) || Number(a.slice(1)) - Number(b.slice(1)),
  );
}
