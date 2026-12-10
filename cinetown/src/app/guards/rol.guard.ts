import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Guard que solo deja entrar a los usuarios con alguno de los roles indicados; al resto los lleva al login. */
export const rolGuard =
  (...roles: string[]): CanActivateFn =>
  () => {
    const usuario = inject(AuthService).usuario();
    const router = inject(Router);
    if (!usuario) return router.createUrlTree(['/login']);
    if (roles.includes(usuario.rol)) return true;
    return router.createUrlTree(['/cartelera']);
  };
