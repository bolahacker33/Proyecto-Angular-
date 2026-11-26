import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Pelicula } from '../../models/pelicula';
import { PeliculaService } from '../../services/pelicula.service';

/** Listado de películas con filtros y paginación. */
@Component({
  selector: 'app-cartelera',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
  ],
  template: `
    <h2>Cartelera</h2>

    <form class="filtros" [formGroup]="form" (ngSubmit)="buscar()">
      <mat-form-field appearance="outline">
        <mat-label>Título</mat-label>
        <input matInput formControlName="titulo" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Género</mat-label>
        <input matInput formControlName="genero" />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Clasificación</mat-label>
        <mat-select formControlName="clasificacion">
          <mat-option value="">Todas</mat-option>
          <mat-option value="TP">TP</mat-option>
          <mat-option value="MAYORES_12">Mayores 12</mat-option>
          <mat-option value="MAYORES_16">Mayores 16</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Estado</mat-label>
        <mat-select formControlName="cartelera">
          <mat-option value="">Todas</mat-option>
          <mat-option value="true">En cartelera</mat-option>
          <mat-option value="false">Fuera de cartelera</mat-option>
        </mat-select>
      </mat-form-field>
      <button mat-flat-button type="submit">Buscar</button>
      <button mat-button type="button" (click)="limpiar()">Limpiar</button>
    </form>

    @if (cargando()) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    @if (!cargando() && !error() && peliculas().length === 0) {
      <p>No hay películas con esos filtros.</p>
    }

    <div class="rejilla">
      @for (p of peliculas(); track p.id) {
        <mat-card>
          <mat-card-header>
            <mat-card-title>{{ p.titulo }}</mat-card-title>
            <mat-card-subtitle>
              {{ p.anio }} · {{ p.duracion }} min · {{ etiqueta(p.clasificacion) }}
            </mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <p>{{ p.sinopsis }}</p>
            <p class="generos">{{ unicos(p.generos).join(' · ') }}</p>
            <p [class]="p.cartelera ? 'en-cartelera' : 'fuera'">
              {{ p.cartelera ? 'En cartelera' : 'Fuera de cartelera' }}
            </p>
          </mat-card-content>
        </mat-card>
      }
    </div>

    <mat-paginator
      [length]="total()"
      [pageSize]="tamanio()"
      [pageIndex]="pagina()"
      [pageSizeOptions]="[5, 10, 20]"
      (page)="cambiarPagina($event)"
    />
  `,
  styles: `
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .rejilla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
      margin: 16px 0;
    }
    .generos {
      font-style: italic;
    }
    .en-cartelera {
      color: #1b6e2d;
      font-weight: bold;
    }
    .fuera {
      color: #666;
    }
    .error {
      color: #b3261e;
    }
  `,
})
export class Cartelera implements OnInit {
  private fb = inject(FormBuilder);
  private servicio = inject(PeliculaService);

  peliculas = signal<Pelicula[]>([]);
  total = signal(0);
  pagina = signal(0);
  tamanio = signal(10);
  cargando = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    titulo: [''],
    genero: [''],
    clasificacion: [''],
    cartelera: ['true'],
  });

  ngOnInit(): void {
    this.cargar();
  }

  /** Aplica los filtros desde la primera página. */
  buscar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  limpiar(): void {
    this.form.reset({ titulo: '', genero: '', clasificacion: '', cartelera: '' });
    this.buscar();
  }

  cambiarPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamanio.set(evento.pageSize);
    this.cargar();
  }

  unicos(generos: string[]): string[] {
    return [...new Set(generos)];
  }

  etiqueta(clasificacion: string): string {
    return clasificacion.replace('_', ' ');
  }

  private cargar(): void {
    const f = this.form.getRawValue();
    this.cargando.set(true);
    this.error.set('');
    this.servicio
      .listar(
        {
          titulo: f.titulo.trim(),
          genero: f.genero.trim(),
          clasificacion: f.clasificacion,
          cartelera: f.cartelera === '' ? undefined : f.cartelera === 'true',
        },
        this.pagina(),
        this.tamanio(),
      )
      .subscribe({
        next: (r) => {
          this.peliculas.set(r.content);
          this.total.set(r.total);
          this.cargando.set(false);
        },
        error: () => {
          this.cargando.set(false);
          this.error.set('No se pudieron cargar las películas');
        },
      });
  }
}
