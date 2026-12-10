import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Pelicula } from '../../models/pelicula';
import { Sesion } from '../../models/sesion';
import { PeliculaService } from '../../services/pelicula.service';
import { SesionService } from '../../services/sesion.service';
import { formatearDuracion, formatearFecha } from '../../utils/formato';
import { precioEntrada } from '../../utils/precios';

/** Detalle de una película con sus géneros y sus próximas sesiones. */
@Component({
  selector: 'app-detalle-pelicula',
  imports: [RouterLink, MatCardModule, MatButtonModule, MatProgressBarModule],
  template: `
    <a matButton routerLink="/cartelera">← Volver a la cartelera</a>

    @if (cargando()) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    @if (pelicula(); as p) {
      <mat-card class="panel">
        <h1>{{ p.titulo }}</h1>
        <p class="datos">
          {{ p.anio }} · {{ formatearDuracion(p.duracion) }} · {{ p.clasificacion }}
        </p>
        <p class="generos">{{ unicos(p.generos).join(' · ') }}</p>
        <p>{{ p.sinopsis || 'Sin sinopsis.' }}</p>
        @if (!p.cartelera) {
          <p class="aviso">Esta película no está en cartelera.</p>
        }
      </mat-card>

      <mat-card class="panel">
        <h2>Próximas sesiones</h2>
        @for (s of sesiones(); track s.id) {
          <div class="sesion">
            <div>
              <strong>{{ formatearFecha(s.fechaHoraInicio) }}</strong>
              <span>Sala {{ s.sala }} · {{ s.asientosLibres }} asientos libres</span>
            </div>
            <span class="precio">{{ euros(precioEntrada(s.precioBase, s.fechaHoraInicio)) }}</span>
          </div>
        } @empty {
          @if (!cargando()) {
            <p class="vacio">No hay sesiones programadas.</p>
          }
        }
        <a matButton="filled" routerLink="/sesiones">Comprar entradas</a>
      </mat-card>
    }
  `,
  styles: `
    .panel { padding: 20px; margin: 12px 0; }
    h1 { margin: 0; font-size: 34px; color: #14162b; }
    h2 { margin: 0 0 12px; }
    .datos { color: #666b8a; margin: 4px 0; }
    .generos { color: #3b3f6b; font-weight: 600; }
    .aviso { color: #b3261e; }
    .error { color: #b3261e; }
    .sesion { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #e9ebf8; }
    .sesion div { display: flex; flex-direction: column; }
    .sesion span { color: #666b8a; font-size: 13px; }
    .precio { font-weight: 700; color: #14162b !important; font-size: 16px !important; }
    .vacio { color: #666b8a; }
    a[matButton="filled"] { margin-top: 12px; }
  `,
})
export class DetallePelicula implements OnInit {
  private ruta = inject(ActivatedRoute);
  private peliculas = inject(PeliculaService);
  private sesionesServicio = inject(SesionService);

  formatearDuracion = formatearDuracion;
  formatearFecha = formatearFecha;
  precioEntrada = precioEntrada;

  pelicula = signal<Pelicula | null>(null);
  sesiones = signal<Sesion[]>([]);
  cargando = signal(false);
  error = signal('');

  ngOnInit(): void {
    const id = Number(this.ruta.snapshot.paramMap.get('id'));
    this.cargando.set(true);
    this.peliculas.obtener(id).subscribe({
      next: (p) => {
        this.pelicula.set(p);
        this.cargarSesiones(id);
      },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(e.status === 404 ? 'La película no existe' : 'No se pudo cargar la película');
      },
    });
  }

  unicos(generos: string[]): string[] {
    return [...new Set(generos ?? [])];
  }

  euros(importe: number): string {
    return importe.toFixed(2).replace('.', ',') + ' €';
  }

  private cargarSesiones(id: number): void {
    this.sesionesServicio.listar(undefined, id).subscribe({
      next: (lista) => {
        const ahora = new Date();
        this.sesiones.set(
          lista
            .filter((s) => new Date(s.fechaHoraInicio) > ahora)
            .sort((a, b) => new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime()),
        );
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No se pudieron cargar las sesiones');
      },
    });
  }
}
