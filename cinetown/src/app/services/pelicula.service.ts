import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pagina } from '../models/pagina';
import { CambiarCartelera, CrearPelicula, EditarPelicula, Pelicula } from '../models/pelicula';

/** FiltrosPelicula tal y como llega en el JSON de la API. */
export interface FiltrosPelicula {
  titulo?: string;
  genero?: string;
  clasificacion?: string;
  cartelera?: boolean;
}

/** Acceso a los endpoints de películas: listado con filtros y paginación, detalle, alta, edición y cambio de cartelera. */
@Injectable({ providedIn: 'root' })
export class PeliculaService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/peliculas`;

  listar(filtros: FiltrosPelicula, pagina: number, tamanio: number): Observable<Pagina<Pelicula>> {
    let params = new HttpParams().set('pagina', pagina).set('tamanio', tamanio);
    if (filtros.titulo) params = params.set('titulo', filtros.titulo);
    if (filtros.genero) params = params.set('genero', filtros.genero);
    if (filtros.clasificacion) params = params.set('clasificacion', filtros.clasificacion);
    if (filtros.cartelera !== undefined) params = params.set('cartelera', filtros.cartelera);

    return this.http.get<any>(this.url, { params }).pipe(
      map((r) => ({
        content: r.content as Pelicula[],
        total: (r.totalElements ?? r.page?.totalElements ?? 0) as number,
      })),
    );
  }

  obtener(id: number): Observable<Pelicula> {
    return this.http.get<Pelicula>(`${this.url}/${id}`);
  }

  crear(datos: CrearPelicula): Observable<Pelicula> {
    return this.http.post<Pelicula>(this.url, datos);
  }

  editar(id: number, datos: EditarPelicula): Observable<Pelicula> {
    return this.http.put<Pelicula>(`${this.url}/${id}`, datos);
  }

  cambiarCartelera(id: number, cartelera: boolean): Observable<Pelicula> {
    const cuerpo: CambiarCartelera = { cartelera };
    return this.http.patch<Pelicula>(`${this.url}/${id}/cartelera`, cuerpo);
  }
}
