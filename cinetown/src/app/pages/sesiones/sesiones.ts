import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MapaSala } from '../../components/mapa-sala/mapa-sala';
import { SeleccionEntradas } from '../../models/seleccion-entradas';
import { Sesion } from '../../models/sesion';
import { CompraService } from '../../services/compra.service';
import { SesionService } from '../../services/sesion.service';
import { fechaHoy } from '../../utils/formato';
import { esMiercoles, precioEntrada } from '../../utils/precios';

/** Mensaje que se muestra junto al resumen de la compra. */
interface Mensaje {
  tipo: 'ok' | 'error' | 'aviso';
  texto: string;
}

/** Cada cuánto se actualiza la pantalla, en milisegundos. */
const REFRESCO_MS = 10000;

/**
 * Pantalla destacada: sesiones del día y compra eligiendo butacas en el mapa de la sala.
 * Se actualiza sola cada 10 segundos (sesiones y butacas ocupadas).
 */
@Component({
  selector: 'app-sesiones',
  imports: [DatePipe, MatButtonModule, MatProgressBarModule, MapaSala],
  templateUrl: './sesiones.html',
  styleUrl: './sesiones.css',
})
export class Sesiones implements OnInit, OnDestroy {
  private sesionService = inject(SesionService);
  private compraService = inject(CompraService);

  readonly esMiercoles = esMiercoles;

  sesiones = signal<Sesion[]>([]);
  fecha = signal(fechaHoy());
  cargando = signal(false);
  error = signal('');
  ultimaActualizacion = signal<Date | null>(null);

  /** Sesión cuyo mapa de butacas está abierto. */
  sesionAbierta = signal<Sesion | null>(null);
  ocupadas = signal<string[]>([]);
  butacasElegidas = signal<string[]>([]);
  comprando = signal(false);
  mensaje = signal<Mensaje | null>(null);

  /** Objeto de dominio con las butacas, el precio y el total de la compra. */
  seleccion = computed(() => {
    const sesion = this.sesionAbierta();
    if (!sesion) return null;
    const seleccion = new SeleccionEntradas(sesion);
    this.butacasElegidas().forEach((b) => seleccion.alternarButaca(b));
    return seleccion;
  });

  /** Identificador del setInterval del refresco automático. */
  private intervalo?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.recargar(true);
    this.intervalo = setInterval(() => this.recargar(false), REFRESCO_MS);
  }

  /** Al salir de la pantalla se detiene el refresco. */
  ngOnDestroy(): void {
    clearInterval(this.intervalo);
  }

  cambiarFecha(valor: string): void {
    if (!valor) return;
    this.fecha.set(valor);
    this.cerrar();
    this.recargar(true);
  }

  /** Abre el mapa de butacas de una sesión. */
  abrir(sesion: Sesion): void {
    this.sesionAbierta.set(sesion);
    this.butacasElegidas.set([]);
    this.ocupadas.set([]);
    this.mensaje.set(null);
    this.recargarOcupadas();
    window.scrollTo(0, 0);
  }

  cerrar(): void {
    this.sesionAbierta.set(null);
    this.butacasElegidas.set([]);
    this.ocupadas.set([]);
    this.mensaje.set(null);
  }

  /** Añade o quita una butaca de la selección. */
  alternarButaca(butaca: string): void {
    const seleccion = this.seleccion();
    if (!seleccion) return;
    if (seleccion.alternarButaca(butaca)) {
      this.butacasElegidas.set(seleccion.butacas);
      this.mensaje.set(null);
    } else {
      this.mensaje.set({ tipo: 'aviso', texto: 'Como máximo puedes elegir 10 butacas por compra' });
    }
  }

  comprar(): void {
    const seleccion = this.seleccion();
    if (!seleccion || this.butacasElegidas().length === 0) return;
    this.comprando.set(true);
    this.mensaje.set(null);

    this.compraService.crear(seleccion.toCrearCompra()).subscribe({
      next: (compra) => {
        this.comprando.set(false);
        this.butacasElegidas.set([]);
        this.mensaje.set({
          tipo: 'ok',
          texto: `¡Compra realizada! Código ${compra.codigo} · Butacas ${(compra.butacas ?? []).join(', ')} · ${this.euros(compra.precioTotal)}`,
        });
        this.recargar(false);
      },
      error: (e) => {
        this.comprando.set(false);
        this.mensaje.set({
          tipo: 'error',
          texto: e.error?.message ?? e.error?.mensaje ?? 'No se pudo realizar la compra',
        });
        this.recargarOcupadas();
      },
    });
  }

  /** Porcentaje de asientos ocupados. */
  ocupacion(s: Sesion): number {
    return Math.round(((s.capacidad - s.asientosLibres) / s.capacidad) * 100);
  }

  haEmpezado(s: Sesion): boolean {
    return new Date(s.fechaHoraInicio) <= new Date();
  }

  precio(s: Sesion): number {
    return precioEntrada(s.precioBase, s.fechaHoraInicio);
  }

  euros(importe: number): string {
    return importe.toFixed(2).replace('.', ',') + ' €';
  }

  /** Pide las sesiones del día y, si hay una abierta, sus butacas ocupadas. */
  private recargar(mostrarCarga: boolean): void {
    const fechaPedida = this.fecha();
    this.cargando.set(mostrarCarga);
    this.sesionService.listar(fechaPedida).subscribe({
      next: (lista) => {
        if (fechaPedida !== this.fecha()) return; // respuesta de una fecha anterior
        this.cargando.set(false);
        this.error.set('');
        this.sesiones.set(
          [...lista].sort(
            (a, b) => new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime(),
          ),
        );
        this.ultimaActualizacion.set(new Date());
        const abierta = this.sesionAbierta();
        if (abierta) this.sesionAbierta.set(lista.find((s) => s.id === abierta.id) ?? abierta);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No se pudieron cargar las sesiones');
      },
    });
    this.recargarOcupadas();
  }

  private recargarOcupadas(): void {
    const abierta = this.sesionAbierta();
    if (!abierta) return;
    this.sesionService.asientosOcupados(abierta.id).subscribe({
      next: (ocupadas) => this.aplicarOcupadas(ocupadas),
      error: () => this.mensaje.set({ tipo: 'error', texto: 'No se pudieron cargar las butacas' }),
    });
  }

  /** Actualiza las ocupadas y avisa si alguna de las elegidas la acaba de comprar otra persona. */
  private aplicarOcupadas(ocupadas: string[]): void {
    this.ocupadas.set(ocupadas);
    const seleccion = this.seleccion();
    if (!seleccion) return;
    const perdidas = seleccion.quitarOcupadas(ocupadas);
    if (perdidas.length > 0) {
      this.butacasElegidas.set(seleccion.butacas);
      this.mensaje.set({ tipo: 'aviso', texto: `Las butacas ${perdidas.join(', ')} acaban de ocuparse` });
    }
  }
}
