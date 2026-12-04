import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sala } from '../models/sala';

/** Acceso al endpoint de salas (solo ADMIN y TAQUILLA). */
@Injectable({ providedIn: 'root' })
export class SalaService {
  private http = inject(HttpClient);

  /** Lista las salas ordenadas por número. */
  listar(): Observable<Sala[]> {
    return this.http
      .get<Sala[]>(`${environment.apiUrl}/salas`)
      .pipe(map((salas) => [...salas].sort((a, b) => a.numero - b.numero)));
  }
}
