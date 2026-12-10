import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MapaSala } from '../../components/mapa-sala/mapa-sala';
import { Compra } from '../../models/compra';
import { SeleccionEntradas } from '../../models/seleccion-entradas';
import { Sesion } from '../../models/sesion';
import { CompraService } from '../../services/compra.service';
import { SesionService } from '../../services/sesion.service';
import { formatearFecha, puedeCancelar, fechaHoy } from '../../utils/formato';
import { esMiercoles } from '../../utils/precios';

/** Clave de sessionStorage donde se guardan las ventas del turno. */
const CLAVE_TURNO = 'ventasTurno';

/**
 * Pantalla de taquilla: venta de entradas eligiendo butacas en el mapa,
 * consulta de compras por código y resumen de las ventas del turno.
 */
@Component({
  selector: 'app-venta-taquilla',
  imports: [MatCardModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MapaSala],
  templateUrl: './taquilla.html',
  styleUrl: './taquilla.css',
})
export class VentaTaquilla implements OnInit {
  private sesionesServicio = inject(SesionService);
  private comprasServicio = inject(CompraService);

  formatearFecha = formatearFecha;
  esMiercoles = esMiercoles;

  // Venta
  fecha = signal(fechaHoy());
  sesiones = signal<Sesion[]>([]);
  sesionElegida = signal<Sesion | null>(null);
  ocupadas = signal<string[]>([]);
  butacasElegidas = signal<string[]>([]);
  cargando = signal(false);
  vendiendo = signal(false);
  error = signal('');
  exito = signal('');

  // Consulta de compras
  codigoBuscado = signal('');
  compraEncontrada = signal<Compra | null>(null);
  buscando = signal(false);
  errorBusqueda = signal('');

  /** Ventas de este turno, la más reciente primero. */
  ventasTurno = signal<Compra[]>(this.cargarTurno());

  /** Ventas que no se han cancelado. */
  ventasValidas = computed(() => this.ventasTurno().filter((c) => c.estado !== 'CANCELADA'));
  totalTurno = computed(() => this.ventasValidas().reduce((total, c) => total + c.precioTotal, 0));
  entradasTurno = computed(() => this.ventasValidas().reduce((total, c) => total + c.numEntradas, 0));

  /** Sesiones del día que aún no han empezado, ordenadas por hora. */
  sesionesDisponibles = computed(() => {
    const ahora = new Date();
    return this.sesiones()
      .filter((s) => new Date(s.fechaHoraInicio) > ahora)
      .sort((a, b) => new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime());
  });

  /** Objeto de dominio con las butacas, el precio y el total de la venta actual. */
  seleccion = computed(() => {
    const sesion = this.sesionElegida();
    if (!sesion) return null;
    const seleccion = new SeleccionEntradas(sesion);
    this.butacasElegidas().forEach((b) => seleccion.alternarButaca(b));
    return seleccion;
  });

  ngOnInit(): void {
    this.cargarSesiones();
  }

  cambiarFecha(valor: string): void {
    this.fecha.set(valor);
    this.sesionElegida.set(null);
    this.butacasElegidas.set([]);
    this.cargarSesiones();
  }

  elegir(sesion: Sesion): void {
    this.sesionElegida.set(sesion);
    this.butacasElegidas.set([]);
    this.ocupadas.set([]);
    this.error.set('');
    this.exito.set('');
    this.cargarOcupadas();
  }

  /** Añade o quita una butaca de la venta. */
  alternarButaca(butaca: string): void {
    const seleccion = this.seleccion();
    if (!seleccion) return;
    if (seleccion.alternarButaca(butaca)) {
      this.butacasElegidas.set(seleccion.butacas);
      this.error.set('');
    } else {
      this.error.set('Como máximo se pueden vender 10 butacas por compra');
    }
  }

  /** Registra la venta en la API y la añade al turno. */
  vender(): void {
    const seleccion = this.seleccion();
    if (!seleccion || this.butacasElegidas().length === 0) return;
    this.vendiendo.set(true);
    this.error.set('');
    this.exito.set('');

    this.comprasServicio.crear(seleccion.toCrearCompra()).subscribe({
      next: (compra) => {
        this.vendiendo.set(false);
        this.actualizarTurno([compra, ...this.ventasTurno()]);
        this.exito.set(
          `Venta ${compra.codigo}: butacas ${(compra.butacas ?? []).join(', ')} · ${this.euros(compra.precioTotal)}`,
        );
        this.butacasElegidas.set([]);
        this.cargarSesiones();
        this.cargarOcupadas();
      },
      error: (e) => {
        this.vendiendo.set(false);
        this.error.set(e.error?.message ?? 'No se pudo hacer la venta');
        this.cargarOcupadas();
      },
    });
  }

  /** Busca una compra por su código. */
  buscar(): void {
    const codigo = this.codigoBuscado().trim();
    if (!codigo) return;
    this.buscando.set(true);
    this.errorBusqueda.set('');
    this.compraEncontrada.set(null);

    this.comprasServicio.obtener(codigo).subscribe({
      next: (compra) => {
        this.buscando.set(false);
        this.compraEncontrada.set(compra);
      },
      error: (e) => {
        this.buscando.set(false);
        this.errorBusqueda.set(
          e.status === 404
            ? 'No existe ninguna compra con ese código'
            : (e.error?.message ?? 'No se pudo buscar la compra'),
        );
      },
    });
  }

  sePuedeCancelar(compra: Compra): boolean {
    return compra.estado !== 'CANCELADA' && puedeCancelar(compra.fechaHoraInicio, compra.parkingUsado);
  }

  /** Cancela la compra y devuelve sus butacas a la sesión. */
  cancelar(compra: Compra): void {
    this.errorBusqueda.set('');
    this.comprasServicio.cancelar(compra.codigo).subscribe({
      next: (actualizada) => {
        this.compraEncontrada.set(actualizada);
        this.actualizarTurno(
          this.ventasTurno().map((v) => (v.codigo === actualizada.codigo ? actualizada : v)),
        );
        this.cargarSesiones();
        this.cargarOcupadas();
      },
      error: (e) => this.errorBusqueda.set(e.error?.message ?? 'No se pudo cancelar la compra'),
    });
  }

  hora(fecha: string): string {
    return fecha.slice(11, 16);
  }

  euros(importe: number): string {
    return importe.toFixed(2).replace('.', ',') + ' €';
  }

  private cargarSesiones(): void {
    this.cargando.set(true);
    this.sesionesServicio.listar(this.fecha()).subscribe({
      next: (lista) => {
        this.sesiones.set(lista);
        const elegida = this.sesionElegida();
        if (elegida) this.sesionElegida.set(lista.find((s) => s.id === elegida.id) ?? elegida);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No se pudieron cargar las sesiones');
      },
    });
  }

  private cargarOcupadas(): void {
    const sesion = this.sesionElegida();
    if (!sesion) return;
    this.sesionesServicio.asientosOcupados(sesion.id).subscribe({
      next: (ocupadas) => this.ocupadas.set(ocupadas),
      error: () => this.error.set('No se pudieron cargar las butacas'),
    });
  }

  /** Guarda las ventas del turno en memoria y en sessionStorage (JSON). */
  private actualizarTurno(ventas: Compra[]): void {
    this.ventasTurno.set(ventas);
    sessionStorage.setItem(CLAVE_TURNO, JSON.stringify(ventas));
  }

  private cargarTurno(): Compra[] {
    const guardado = sessionStorage.getItem(CLAVE_TURNO);
    return guardado ? (JSON.parse(guardado) as Compra[]) : [];
  }
}
