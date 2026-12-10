import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Ocupacion, Recaudacion } from '../../models/informes';
import { Pelicula } from '../../models/pelicula';
import { InformeService } from '../../services/informe.service';
import { PeliculaService } from '../../services/pelicula.service';
import { formatearFecha, fechaHoy } from '../../utils/formato';

/** Informes del administrador: ocupación de las sesiones de un día y recaudación por película. */
@Component({
  selector: 'app-admin-informes',
  imports: [MatCardModule, MatButtonModule, MatFormFieldModule, MatSelectModule, MatProgressBarModule],
  template: `
    <header class="cabecera">
      <h1>Informes</h1>
      <p>Ocupación de las sesiones y recaudación por película</p>
    </header>

    <mat-card class="panel">
      <h2>Ocupación por día</h2>
      <div class="filtros">
        <input type="date" [value]="fecha()" (change)="fecha.set($any($event.target).value)" />
        <button matButton="filled" (click)="cargarOcupacion()">Consultar</button>
      </div>
      @if (cargandoOcupacion()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (errorOcupacion()) {
        <p class="error">{{ errorOcupacion() }}</p>
      }
      <table>
        <thead>
          <tr>
            <th>Sesión</th>
            <th>Película</th>
            <th>Sala</th>
            <th>Inicio</th>
            <th>Vendidas</th>
            <th>Ocupación</th>
          </tr>
        </thead>
        <tbody>
          @for (o of ocupacion(); track o.sesionId) {
            <tr>
              <td>{{ o.sesionId }}</td>
              <td class="titulo">{{ o.pelicula }}</td>
              <td>{{ o.sala }}</td>
              <td>{{ formatearFecha(o.fechaHoraInicio) }}</td>
              <td>{{ o.entradasVendidas }} / {{ o.capacidad }}</td>
              <td>{{ o.porcentajeOcupacion }} %</td>
            </tr>
          }
        </tbody>
      </table>
      @if (!cargandoOcupacion() && ocupacion().length === 0) {
        <p class="vacio">No hay sesiones ese día.</p>
      } @else {
        <p class="total">Entradas vendidas ese día: {{ totalVendidas() }}</p>
      }
    </mat-card>

    <mat-card class="panel">
      <h2>Recaudación por película</h2>
      <mat-form-field appearance="outline">
        <mat-label>Película</mat-label>
        <mat-select (selectionChange)="verRecaudacion($event.value)">
          @for (p of peliculas(); track p.id) {
            <mat-option [value]="p.id">{{ p.titulo }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      @if (cargandoRecaudacion()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (errorRecaudacion()) {
        <p class="error">{{ errorRecaudacion() }}</p>
      }
      @if (recaudacion(); as r) {
        <div class="resumen">
          <div>
            <span>Entradas vendidas</span>
            <strong>{{ r.entradasVendidas }}</strong>
          </div>
          <div>
            <span>Recaudación total</span>
            <strong>{{ euros(r.recaudacionTotal) }}</strong>
          </div>
        </div>
      }
    </mat-card>
  `,
  styles: `
    .cabecera h1 { margin: 0; font-size: 34px; color: #14162b; }
    .cabecera p { margin: 4px 0 20px; color: #666b8a; }
    .panel { padding: 16px; margin-bottom: 16px; overflow-x: auto; }
    .panel h2 { margin: 0 0 12px; }
    .filtros { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; }
    .filtros input { padding: 8px; border: 1px solid #c9cce6; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: #666b8a; padding: 8px; border-bottom: 2px solid #e9ebf8; }
    td { padding: 8px; border-bottom: 1px solid #e9ebf8; }
    .titulo { font-weight: 600; }
    .total { text-align: right; font-weight: 600; }
    .vacio { text-align: center; color: #666b8a; }
    .error { color: #b3261e; }
    .resumen { display: flex; gap: 32px; }
    .resumen div { display: flex; flex-direction: column; }
    .resumen span { color: #666b8a; font-size: 13px; }
    .resumen strong { font-size: 28px; color: #14162b; }
  `,
})
export class AdminInformes implements OnInit {
  private servicio = inject(InformeService);
  private peliculasServicio = inject(PeliculaService);

  formatearFecha = formatearFecha;

  fecha = signal(fechaHoy());
  ocupacion = signal<Ocupacion[]>([]);
  cargandoOcupacion = signal(false);
  errorOcupacion = signal('');
  totalVendidas = computed(() => this.ocupacion().reduce((total, o) => total + o.entradasVendidas, 0));

  peliculas = signal<Pelicula[]>([]);
  recaudacion = signal<Recaudacion | null>(null);
  cargandoRecaudacion = signal(false);
  errorRecaudacion = signal('');

  ngOnInit(): void {
    this.cargarOcupacion();
    this.peliculasServicio.listar({}, 0, 100).subscribe({
      next: (r) => this.peliculas.set(r.content),
      error: () => this.errorRecaudacion.set('No se pudieron cargar las películas'),
    });
  }

  cargarOcupacion(): void {
    this.cargandoOcupacion.set(true);
    this.errorOcupacion.set('');
    this.servicio.ocupacion(this.fecha()).subscribe({
      next: (datos) => {
        this.ocupacion.set(datos);
        this.cargandoOcupacion.set(false);
      },
      error: (e) => {
        this.ocupacion.set([]);
        this.cargandoOcupacion.set(false);
        this.errorOcupacion.set(e.error?.message ?? 'No se pudo cargar la ocupación');
      },
    });
  }

  verRecaudacion(peliculaId: number): void {
    this.cargandoRecaudacion.set(true);
    this.errorRecaudacion.set('');
    this.recaudacion.set(null);
    this.servicio.recaudacion(peliculaId).subscribe({
      next: (r) => {
        this.recaudacion.set(r);
        this.cargandoRecaudacion.set(false);
      },
      error: (e) => {
        this.cargandoRecaudacion.set(false);
        this.errorRecaudacion.set(e.error?.message ?? 'No se pudo cargar la recaudación');
      },
    });
  }

  euros(importe: number): string {
    return importe.toFixed(2).replace('.', ',') + ' €';
  }
}
