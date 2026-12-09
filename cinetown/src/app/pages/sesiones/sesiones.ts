import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subject, catchError, forkJoin, map, merge, of, switchMap, tap, timer } from 'rxjs';
import { MapaSala } from '../../components/mapa-sala/mapa-sala';
import { SeleccionEntradas } from '../../models/seleccion-entradas';
import { Sesion } from '../../models/sesion';
import { CompraService } from '../../services/compra.service';
import { SesionService } from '../../services/sesion.service';
import { esMiercoles, precioEntrada } from '../../utils/precios';

interface Mensaje {
  tipo: 'ok' | 'error' | 'aviso';
  texto: string;
}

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
export class Sesiones implements OnInit {
  private sesionService = inject(SesionService);
  private compraService = inject(CompraService);
  private destroyRef = inject(DestroyRef);

  readonly esMiercoles = esMiercoles;

  sesiones = signal<Sesion[]>([]);
  fecha = signal(new Date().toLocaleDateString('sv-SE')); // yyyy-MM-dd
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

  /** Peticiones de recarga: true = mostrar barra de carga, false = recarga silenciosa. */
  private recarga$ = new Subject<boolean>();

  ngOnInit(): void {
    // Cada 10 s (y cuando se pide) recarga las sesiones y las butacas de la sesión abierta.
    merge(timer(0, 10000).pipe(map(() => false)), this.recarga$)
      .pipe(
        tap((mostrarCarga) => this.cargando.set(mostrarCarga)),
        switchMap(() => {
          const abierta = this.sesionAbierta();
          return forkJoin({
            lista: this.sesionService.listar(this.fecha()).pipe(catchError(() => of(null))),
            ocupadas: abierta
              ? this.sesionService.asientosOcupados(abierta.id).pipe(catchError(() => of(null)))
              : of(null),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ lista, ocupadas }) => {
        this.cargando.set(false);
        if (lista) {
          this.error.set('');
          this.sesiones.set([...lista].sort((a, b) => a.fechaHoraInicio.localeCompare(b.fechaHoraInicio)));
          this.ultimaActualizacion.set(new Date());
          const abierta = this.sesionAbierta();
          if (abierta) this.sesionAbierta.set(lista.find((s) => s.id === abierta.id) ?? abierta);
        } else {
          this.error.set('No se pudieron cargar las sesiones');
        }
        if (ocupadas) this.aplicarOcupadas(ocupadas);
      });
  }

  cambiarFecha(valor: string): void {
    if (!valor) return;
    this.fecha.set(valor);
    this.cerrar();
    this.recarga$.next(true);
  }

  /** Abre el mapa de butacas de una sesión. */
  abrir(sesion: Sesion): void {
    this.sesionAbierta.set(sesion);
    this.butacasElegidas.set([]);
    this.ocupadas.set([]);
    this.mensaje.set(null);
    this.recargarOcupadas();
    setTimeout(() =>
      document.getElementById('panel-butacas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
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
        this.recarga$.next(false);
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
