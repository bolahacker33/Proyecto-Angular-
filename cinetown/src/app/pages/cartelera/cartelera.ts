import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Pelicula } from '../../models/pelicula';
import { PeliculaService } from '../../services/pelicula.service';
import { formatearDuracion } from '../../utils/formato';
import { esMiercoles } from '../../utils/precios';

/** Listado de películas con filtros y paginación, con aspecto de cartelera de cine. */
@Component({
  selector: 'app-cartelera',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
  ],
  templateUrl: './cartelera.html',
  styleUrl: './cartelera.css',
})
export class Cartelera implements OnInit {
  private fb = inject(FormBuilder);
  private servicio = inject(PeliculaService);

  formatearDuracion = formatearDuracion;

  /** Los miércoles se muestra el aviso del descuento. */
  hoyEsMiercoles = esMiercoles(new Date());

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

  /** Elimina géneros repetidos. */
  unicos(generos: string[]): string[] {
    return [...new Set(generos ?? [])];
  }

  /** Texto corto de la clasificación: TP, +12, +16. */
  etiqueta(clasificacion: string): string {
    return clasificacion === 'TP' ? 'TP' : clasificacion.replace('MAYORES_', '+');
  }

  /** Código de color de la clasificación por edad, para el círculo del póster. */
  colorEdad(clasificacion: string): string {
    if (clasificacion === 'TP') return 'tp';
    return ['MAYORES_7', 'MAYORES_12'].includes(clasificacion) ? 'm12' : 'm16';
  }

  /** Degradado propio para cada película, calculado a partir de su id. */
  fondo(id: number): string {
    const tono = (id * 47) % 360;
    return `linear-gradient(160deg, hsl(${tono}, 55%, 42%), hsl(${(tono + 40) % 360}, 60%, 22%) 70%, #0d0b16)`;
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
