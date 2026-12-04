import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { OpcionMenu } from './models/usuario';
import { AuthService } from './services/auth.service';

/** Estructura general: barra superior con el menú según el rol, contenido y pie. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private auth = inject(AuthService);
  private router = inject(Router);

  usuario = this.auth.usuario;
  menuAbierto = signal(false);
  anio = new Date().getFullYear();

  /** Opciones del menú: las del rol (polimorfismo) o la cartelera si no hay sesión. */
  opciones = computed<OpcionMenu[]>(
    () => this.usuario()?.opcionesMenu() ?? [{ texto: 'Cartelera', ruta: '/cartelera' }],
  );

  /** Inicial del usuario para el avatar. */
  inicial = computed(() => this.usuario()?.username.charAt(0).toUpperCase() ?? '');

  salir(): void {
    this.auth.logout();
    this.menuAbierto.set(false);
    this.router.navigate(['/login']);
  }
}
