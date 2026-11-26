import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Compra, CrearCompra } from '../models/compra';

/** Acceso a los endpoints de compras de entradas. */
@Injectable({ providedIn: 'root' })
export class CompraService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/compras`;

  /** Compra entradas para una sesión. */
  crear(datos: CrearCompra): Observable<Compra> {
    return this.http.post<Compra>(this.url, datos);
  }
}
