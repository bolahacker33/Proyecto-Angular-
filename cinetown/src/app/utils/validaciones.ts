import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Validador de formulario: la fecha tiene que ser posterior al momento actual. */
export function fechaFutura(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  return new Date(control.value).getTime() > Date.now() ? null : { pasada: true };
}

/** Pasa el valor de un input datetime-local (yyyy-MM-ddTHH:mm) al formato de la API, con segundos. */
export function aFechaApi(valor: string): string {
  return valor.length === 16 ? `${valor}:00` : valor;
}
