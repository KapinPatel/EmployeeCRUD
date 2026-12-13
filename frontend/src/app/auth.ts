import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

// Guard: if there is no token, send the user to the login page
export const authGuard: CanActivateFn = () =>
  localStorage.getItem('token') ? true : inject(Router).createUrlTree(['/login']);

// Interceptor: adds the token to every request, and logs out if it has expired
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');
  if (token) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

  return next(req).pipe(catchError(err => {
    if (err.status === 401 && !req.url.endsWith('/Login')) {
      localStorage.removeItem('token');
      router.navigate(['/login']);
    }
    return throwError(() => err);
  }));
};