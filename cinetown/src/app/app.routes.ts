import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { rolGuard } from './guards/rol.guard';
import { AdminPeliculas } from './pages/admin-peliculas/admin-peliculas';
import { AdminInformes } from './pages/admin-informes/admin-informes';
import { AdminSesiones } from './pages/admin-sesiones/admin-sesiones';
import { VentaTaquilla } from './pages/taquilla/taquilla';
import { Cartelera } from './pages/cartelera/cartelera';
import { DetallePelicula } from './pages/detalle-pelicula/detalle-pelicula';
import { Compras } from './pages/compras/compras';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Sesiones } from './pages/sesiones/sesiones';

/** Rutas de la aplicación. Los guards protegen cada vista según la sesión y el rol del usuario. */
export const routes: Routes = [
  { path: '', redirectTo: 'cartelera', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'cartelera', component: Cartelera },
  { path: 'pelicula/:id', component: DetallePelicula },
  { path: 'sesiones', component: Sesiones, canActivate: [rolGuard('CLIENTE', 'TAQUILLA')] },
  {
    path: 'mis-compras',
    component: Compras,
    canActivate: [rolGuard('CLIENTE')],
    data: { titulo: 'Mis compras', usuario: false },
  },
  {
    path: 'compras',
    component: Compras,
    canActivate: [rolGuard('TAQUILLA', 'ADMIN')],
    data: { titulo: 'Compras', usuario: true },
  },
  { path: 'taquilla', component: VentaTaquilla, canActivate: [rolGuard('TAQUILLA')] },
  { path: 'admin/peliculas', component: AdminPeliculas, canActivate: [rolGuard('ADMIN')] },
  { path: 'admin/informes', component: AdminInformes, canActivate: [rolGuard('ADMIN')] },
  { path: 'admin/sesiones', component: AdminSesiones, canActivate: [rolGuard('ADMIN')] },
  { path: '**', redirectTo: 'cartelera' },
];
