import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { CrearPelicula, Pelicula } from '../../models/pelicula';
import { PeliculaService } from '../../services/pelicula.service';

interface Aviso {
  tipo: 'ok' | 'error';
  texto: string;
}

/** Gestión de películas del administrador: alta, edición y paso a cartelera o retirada. */
@Component({
  selector: 'app-admin-peliculas',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    MatProgressBarModule,
  ],
  template: `
    <header class="cabecera">
      <div>
        <h1>Películas</h1>
        <p>Da de alta, edita y gestiona la cartelera</p>
      </div>
      <button matButton="filled" (click)="nueva()">+ Nueva película</button>
    </header>

    @if (aviso(); as a) {
      <p class="aviso" [class.error]="a.tipo === 'error'">{{ a.texto }}</p>
    }

    @if (mostrarForm()) {
      <mat-card class="panel">
        <h2>{{ editando() ? 'Editar película' : 'Nueva película' }}</h2>
        @if (guardando()) {
          <mat-progress-bar mode="indeterminate" />
        }
        @if (errorForm()) {
          <p class="aviso error">{{ errorForm() }}</p>
        }
        <form class="form" [formGroup]="form" (ngSubmit)="guardar()">
          <mat-form-field appearance="outline" class="ancho">
            <mat-label>Título</mat-label>
            <input matInput formControlName="titulo" />
            <mat-error>El título es obligatorio (máximo 150 caracteres)</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Año</mat-label>
            <input matInput type="number" formControlName="anio" />
            <mat-error>Año entre 1888 y 2100</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Duración (min)</mat-label>
            <input matInput type="number" formControlName="duracion" />
            <mat-error>Entre 1 y 600 minutos</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Clasificación</mat-label>
            <mat-select formControlName="clasificacion">
              <mat-option value="TP">Todos los públicos</mat-option>
              <mat-option value="MAYORES_12">Mayores 12</mat-option>
              <mat-option value="MAYORES_16">Mayores 16</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="ancho">
            <mat-label>Géneros (separados por comas)</mat-label>
            <input matInput formControlName="generos" placeholder="Acción, Aventura" />
            <mat-error>Indica al menos un género</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline" class="ancho">
            <mat-label>Sinopsis</mat-label>
            <textarea matInput rows="3" formControlName="sinopsis"></textarea>
          </mat-form-field>
          <div class="botones ancho">
            <button matButton="filled" type="submit" [disabled]="guardando()">Guardar</button>
            <button matButton="outlined" type="button" (click)="cancelar()">Cancelar</button>
          </div>
        </form>
      </mat-card>
    }

    @if (cargando()) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (error()) {
      <p class="aviso error">{{ error() }}</p>
    }

    <mat-card class="panel tabla">
      <table>
        <thead>
          <tr>
            <th>Título</th>
            <th>Año</th>
            <th>Min.</th>
            <th>Clasif.</th>
            <th>Géneros</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (p of peliculas(); track p.id) {
            <tr>
              <td class="titulo">{{ p.titulo }}</td>
              <td>{{ p.anio }}</td>
              <td>{{ p.duracion }}</td>
              <td>{{ p.clasificacion }}</td>
              <td>{{ unicos(p.generos).join(', ') }}</td>
              <td>
                <span class="estado" [class.on]="p.cartelera">
                  {{ p.cartelera ? 'En cartelera' : 'Fuera' }}
                </span>
              </td>
              <td class="acciones">
                <button matButton="outlined" (click)="editar(p)">Editar</button>
                <button matButton="outlined" (click)="alternarCartelera(p)">
                  {{ p.cartelera ? 'Quitar' : 'Poner' }}
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (!cargando() && peliculas().length === 0) {
        <p class="vacio">No hay películas.</p>
      }
    </mat-card>

    <mat-paginator
      [length]="total()"
      [pageSize]="tamanio()"
      [pageIndex]="pagina()"
      [pageSizeOptions]="[5, 10, 20]"
      (page)="cambiarPagina($event)"
    />
  `,
  styles: `
    .cabecera { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .cabecera h1 { margin: 0; font-size: 34px; color: #14162b; }
    .cabecera p { margin: 4px 0 20px; color: #666b8a; }
    .panel { padding: 16px; margin-bottom: 16px; }
    .panel h2 { margin: 0 0 12px; }
    .form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .ancho { grid-column: 1 / -1; }
    .botones { display: flex; gap: 8px; }
    .aviso { color: #1b6e2d; }
    .aviso.error { color: #b3261e; }
    .tabla { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: #666b8a; padding: 8px; border-bottom: 2px solid #e9ebf8; }
    td { padding: 8px; border-bottom: 1px solid #e9ebf8; vertical-align: middle; }
    .titulo { font-weight: 600; }
    .estado { background: #eee; color: #555; font-size: 12px; padding: 3px 10px; border-radius: 12px; white-space: nowrap; }
    .estado.on { background: #e3f4e8; color: #1b6e2d; }
    .acciones { display: flex; gap: 6px; justify-content: flex-end; }
    .vacio { text-align: center; color: #666b8a; }
  `,
})
export class AdminPeliculas implements OnInit {
  private fb = inject(FormBuilder);
  private servicio = inject(PeliculaService);

  peliculas = signal<Pelicula[]>([]);
  total = signal(0);
  pagina = signal(0);
  tamanio = signal(10);
  cargando = signal(false);
  guardando = signal(false);
  error = signal('');
  errorForm = signal('');
  aviso = signal<Aviso | null>(null);
  mostrarForm = signal(false);
  editando = signal<Pelicula | null>(null);

  form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(150)]],
    anio: [new Date().getFullYear(), [Validators.required, Validators.min(1888), Validators.max(2100)]],
    duracion: [90, [Validators.required, Validators.min(1), Validators.max(600)]],
    clasificacion: ['TP', Validators.required],
    generos: ['', Validators.required],
    sinopsis: [''],
  });

  ngOnInit(): void {
    this.cargar();
  }

  nueva(): void {
    this.editando.set(null);
    this.form.reset({
      titulo: '',
      anio: new Date().getFullYear(),
      duracion: 90,
      clasificacion: 'TP',
      generos: '',
      sinopsis: '',
    });
    this.errorForm.set('');
    this.mostrarForm.set(true);
  }

  editar(p: Pelicula): void {
    this.editando.set(p);
    this.form.reset({
      titulo: p.titulo,
      anio: p.anio,
      duracion: p.duracion,
      clasificacion: p.clasificacion,
      generos: this.unicos(p.generos).join(', '),
      sinopsis: p.sinopsis ?? '',
    });
    this.errorForm.set('');
    this.mostrarForm.set(true);
  }

  cancelar(): void {
    this.mostrarForm.set(false);
    this.editando.set(null);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const datos: CrearPelicula = {
      titulo: v.titulo.trim(),
      anio: v.anio,
      duracion: v.duracion,
      clasificacion: v.clasificacion,
      sinopsis: v.sinopsis.trim() || undefined,
      generos: this.aGeneros(v.generos),
    };
    const editada = this.editando();
    const peticion = editada ? this.servicio.editar(editada.id, datos) : this.servicio.crear(datos);

    this.guardando.set(true);
    this.errorForm.set('');
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.mostrarForm.set(false);
        this.editando.set(null);
        this.aviso.set({ tipo: 'ok', texto: editada ? 'Película actualizada' : 'Película creada' });
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.errorForm.set(this.textoError(e, 'No se pudo guardar la película'));
      },
    });
  }

  alternarCartelera(p: Pelicula): void {
    this.aviso.set(null);
    this.servicio.cambiarCartelera(p.id, !p.cartelera).subscribe({
      next: () => {
        this.aviso.set({
          tipo: 'ok',
          texto: p.cartelera ? `"${p.titulo}" sale de cartelera` : `"${p.titulo}" entra en cartelera`,
        });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'error', texto: this.textoError(e, 'No se pudo cambiar el estado') }),
    });
  }

  cambiarPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamanio.set(evento.pageSize);
    this.cargar();
  }

  unicos(generos: string[]): string[] {
    return [...new Set(generos ?? [])];
  }

  private aGeneros(texto: string): string[] {
    return [...new Set(texto.split(',').map((g) => g.trim()).filter((g) => g.length > 0))];
  }

  private textoError(e: any, porDefecto: string): string {
    return e.error?.message ?? e.error?.mensaje ?? porDefecto;
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.servicio.listar({}, this.pagina(), this.tamanio()).subscribe({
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
