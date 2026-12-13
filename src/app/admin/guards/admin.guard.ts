import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AdminAuthService } from '../services/admin-auth.service';

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AdminAuthService);
  const router = inject(Router);

  if (auth.loading()) {
    await new Promise<void>((resolve) => {
      const check = () => (auth.loading() ? setTimeout(check, 25) : resolve());
      check();
    });
  }

  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/mh-console/login']);
};
