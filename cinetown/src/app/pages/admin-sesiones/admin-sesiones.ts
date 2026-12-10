import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Pelicula } from '../../models/pelicula';
import { Sala } from '../../models/sala';
import { Sesion } from '../../models/sesion';
import { PeliculaService } from '../../services/pelicula.service';
import { SalaService } from '../../services/sala.service';
import { SesionService } from '../../services/sesion.service';
import { formatearFecha } from '../../utils/formato';
import { aFechaApi, fechaFutura } from '../../utils/validaciones';

/** Grupo de sesiones de un mismo día. */
interface GrupoDia {
  fecha: string;
  sesiones: Sesion[];
}

/** Pantalla de administración para programar sesiones y ver la programación por día. */
@Component({
  selector: 'app-admin-sesiones',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
  ],
  templateUrl: './admin-sesiones.html',
  styleUrl: './admin-sesiones.css',
})
export class AdminSesiones implements OnInit {
  private fb = inject(FormBuilder);
  private sesionesServicio = inject(SesionService);
  private salasServicio = inject(SalaService);
  private peliculasServicio = inject(PeliculaService);

  formatearFecha = formatearFecha;

  peliculas = signal<Pelicula[]>([]);
  salas = signal<Sala[]>([]);
  sesiones = signal<Sesion[]>([]);
  verPasadas = signal(false);

  cargando = signal(false);
  guardando = signal(false);
  error = signal('');
  errorListado = signal('');
  exito = signal('');

  form = this.fb.nonNullable.group({
    peliculaId: [0, [Validators.required, Validators.min(1)]],
    salaId: [0, [Validators.required, Validators.min(1)]],
    fechaHoraInicio: ['', [Validators.required, fechaFutura]],
    precioBase: [8, [Validators.required, Validators.min(1), Validators.max(30)]],
  });

  /** Sesiones filtradas, ordenadas y agrupadas por día. */
  grupos = computed<GrupoDia[]>(() => {
    const ahora = new Date();
    const visibles = this.sesiones()
      .filter((s) => this.verPasadas() || new Date(s.fechaHoraInicio) > ahora)
      .sort((a, b) => new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime());

    const porDia = visibles.reduce((mapa, s) => {
      const dia = s.fechaHoraInicio.slice(0, 10);
      return mapa.set(dia, [...(mapa.get(dia) ?? []), s]);
    }, new Map<string, Sesion[]>());

    return [...porDia].map(([fecha, sesiones]) => ({ fecha, sesiones }));
  });

  ngOnInit(): void {
    this.peliculasServicio.listar({}, 0, 100).subscribe({
      next: (r) => this.peliculas.set(r.content.filter((p: Pelicula) => p.cartelera)),
      error: () => this.error.set('No se pudieron cargar las películas'),
    });
    this.salasServicio.listar().subscribe({
      next: (salas) => this.salas.set(salas),
      error: () => this.error.set('No se pudieron cargar las salas'),
    });
    this.cargarSesiones();
  }

  /** Envía la sesión a la API y recarga la programación. */
  guardar(): void {
    if (this.form.invalid) return;
    const valores = this.form.getRawValue();
    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    this.sesionesServicio
      .crear({ ...valores, fechaHoraInicio: aFechaApi(valores.fechaHoraInicio) })
      .subscribe({
        next: (s) => {
          this.guardando.set(false);
          this.exito.set(`Sesión programada: ${s.pelicula}, sala ${s.sala}, ${formatearFecha(s.fechaHoraInicio)}`);
          this.form.reset();
          this.cargarSesiones();
        },
        error: (e) => {
          this.guardando.set(false);
          this.error.set(e.error?.message ?? 'No se pudo programar la sesión');
        },
      });
  }

  /** Borra una sesión sin compras (DELETE) y recarga la programación. */
  borrar(sesion: Sesion): void {
    if (!confirm(`¿Borrar la sesión de ${sesion.pelicula} del ${formatearFecha(sesion.fechaHoraInicio)}?`)) return;
    this.error.set('');
    this.exito.set('');
    this.sesionesServicio.borrar(sesion.id).subscribe({
      next: () => {
        this.exito.set(`Sesión de ${sesion.pelicula} borrada`);
        this.cargarSesiones();
      },
      error: (e) => this.error.set(e.error?.message ?? 'No se pudo borrar la sesión'),
    });
  }

  /** Nombre largo del día, por ejemplo "sábado, 5 de diciembre". */
  nombreDia(fecha: string): string {
    return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  euros(importe: number): string {
    return importe.toFixed(2).replace('.', ',') + ' €';
  }

  private cargarSesiones(): void {
    this.cargando.set(true);
    this.errorListado.set('');
    this.sesionesServicio.listar().subscribe({
      next: (lista) => {
        this.sesiones.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.errorListado.set('No se pudieron cargar las sesiones');
      },
    });
  }
}
