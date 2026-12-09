import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { CrearSesion, Sesion } from '../models/sesion';

/** Acceso a los endpoints de sesiones. */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/sesiones`;

  /** Lista las sesiones, opcionalmente de una fecha (yyyy-MM-dd) y/o de una película. */
  listar(fecha?: string, peliculaId?: number): Observable<Sesion[]> {
    let params = new HttpParams();
    if (fecha) params = params.set('fecha', fecha);
    if (peliculaId) params = params.set('peliculaId', peliculaId);
    // La API puede devolver un array o una página: aceptamos las dos formas.
    return this.http
      .get<any>(this.url, { params })
      .pipe(map((r) => (Array.isArray(r) ? r : r.content) as Sesion[]));
  }

  /** Butacas ya ocupadas de una sesión, por ejemplo ["A3", "C7"]. */
  asientosOcupados(sesionId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.url}/${sesionId}/asientos`);
  }

  /** Programa una sesión nueva (solo ADMIN). */
  crear(sesion: CrearSesion): Observable<Sesion> {
    return this.http.post<Sesion>(this.url, sesion);
  }

  /** Borra una sesión que todavía no tiene compras (solo ADMIN). */
  borrar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
