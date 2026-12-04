import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario, crearUsuario } from '../models/usuario';

/** Datos del usuario que devuelve la API. */
export interface RespuestaUsuario {
  username: string;
  rol: string;
}

/** Respuesta de POST /auth/login. */
export interface RespuestaLogin extends RespuestaUsuario {
  token: string;
  tipo: string;
  expiraEnSegundos: number;
}

/** Gestiona el login con JWT, el registro y la sesión del usuario. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private temporizador?: ReturnType<typeof setTimeout>;
  private usuarioActual = signal<Usuario | null>(this.cargarUsuario());

  readonly usuario = this.usuarioActual.asReadonly();
  readonly estaLogueado = computed(() => this.usuarioActual() !== null);

  /** Token JWT guardado, o null si no hay sesión o ha caducado. */
  get token(): string | null {
    return this.sesionCaducada() ? null : sessionStorage.getItem('token');
  }

  /** Pide el token a la API y guarda la sesión. */
  login(username: string, password: string): Observable<RespuestaLogin> {
    return this.http
      .post<RespuestaLogin>(`${environment.apiUrl}/auth/login`, { username, password })
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  /** Crea una cuenta nueva con rol CLIENTE. */
  registro(username: string, password: string): Observable<RespuestaUsuario> {
    return this.http.post<RespuestaUsuario>(`${environment.apiUrl}/auth/registro`, {
      username,
      password,
    });
  }

  /** Cierra la sesión y borra los datos guardados. */
  logout(): void {
    clearTimeout(this.temporizador);
    ['token', 'sesion', 'expira'].forEach((clave) => sessionStorage.removeItem(clave));
    this.usuarioActual.set(null);
  }

  /** Guarda el token, el usuario y el momento en que caduca. */
  private guardarSesion(respuesta: RespuestaLogin): void {
    const expira = Date.now() + respuesta.expiraEnSegundos * 1000;
    sessionStorage.setItem('token', respuesta.token);
    sessionStorage.setItem('expira', String(expira));
    sessionStorage.setItem(
      'sesion',
      JSON.stringify({ username: respuesta.username, rol: respuesta.rol }),
    );
    this.usuarioActual.set(crearUsuario(respuesta.username, respuesta.rol));
    this.programarCaducidad(expira);
  }

  /** Cierra la sesión automáticamente cuando caduca el token. */
  private programarCaducidad(expira: number): void {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => {
      this.logout();
      this.router.navigate(['/login']);
    }, expira - Date.now());
  }

  private sesionCaducada(): boolean {
    const expira = Number(sessionStorage.getItem('expira'));
    return !expira || Date.now() >= expira;
  }

  /** Recupera la sesión al recargar la página, si el token sigue vigente. */
  private cargarUsuario(): Usuario | null {
    const guardado = sessionStorage.getItem('sesion');
    if (!guardado || this.sesionCaducada()) {
      ['token', 'sesion', 'expira'].forEach((clave) => sessionStorage.removeItem(clave));
      return null;
    }
    this.programarCaducidad(Number(sessionStorage.getItem('expira')));
    const respuesta = JSON.parse(guardado) as RespuestaUsuario;
    return crearUsuario(respuesta.username, respuesta.rol);
  }
}
