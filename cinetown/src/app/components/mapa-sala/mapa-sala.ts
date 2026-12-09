import { Component, computed, input, output } from '@angular/core';
import { generarFilas } from '../../utils/butacas';

/** Estado de una butaca en el mapa. */
export type EstadoButaca = 'libre' | 'seleccionada' | 'ocupada';

/**
 * Mapa de una sala de cine. Componente reutilizable:
 * recibe la capacidad y las butacas ocupadas y seleccionadas con input(),
 * y avisa con output() de la butaca que se pulsa.
 */
@Component({
  selector: 'app-mapa-sala',
  templateUrl: './mapa-sala.html',
  styleUrl: './mapa-sala.css',
})
export class MapaSala {
  capacidad = input.required<number>();
  ocupadas = input<string[]>([]);
  seleccionadas = input<string[]>([]);
  deshabilitado = input(false);

  /** Butaca pulsada (para añadirla o quitarla de la selección). */
  alternar = output<string>();

  filas = computed(() => generarFilas(this.capacidad()));
  private ocupadasSet = computed(() => new Set(this.ocupadas()));
  private seleccionadasSet = computed(() => new Set(this.seleccionadas()));

  estado(butaca: string): EstadoButaca {
    if (this.ocupadasSet().has(butaca)) return 'ocupada';
    if (this.seleccionadasSet().has(butaca)) return 'seleccionada';
    return 'libre';
  }

  pulsar(butaca: string): void {
    if (this.deshabilitado() || this.estado(butaca) === 'ocupada') return;
    this.alternar.emit(butaca);
  }
}
