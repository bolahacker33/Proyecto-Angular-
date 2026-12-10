import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Ocupacion, Recaudacion } from '../models/informes';

/** Acceso a los informes de la API: recaudación por película y ocupación por día (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class InformeService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  recaudacion(peliculaId: number): Observable<Recaudacion> {
    return this.http.get<Recaudacion>(`${this.url}/peliculas/${peliculaId}/recaudacion`);
  }

  ocupacion(fecha: string): Observable<Ocupacion[]> {
    const params = new HttpParams().set('fecha', fecha);
    return this.http
      .get<any>(`${this.url}/informes/ocupacion`, { params })
      .pipe(map((r) => (Array.isArray(r) ? r : r.content) as Ocupacion[]));
  }
}
