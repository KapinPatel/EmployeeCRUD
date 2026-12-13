import { bootstrapApplication } from '@angular/platform-browser';
import { Component, inject } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, Router, RouterLink, RouterLinkActive, RouterOutlet, Routes } from '@angular/router';
import { authGuard, authInterceptor } from './app/auth';
import { LoginComponent } from './app/pages/login.component';
import { ListComponent } from './app/pages/list.component';
import { FormComponent } from './app/pages/form.component';
import { DetailComponent } from './app/pages/detail.component';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'employees', component: ListComponent, canActivate: [authGuard] },
  { path: 'employees/add', component: FormComponent, canActivate: [authGuard] },
  { path: 'employees/edit/:id', component: FormComponent, canActivate: [authGuard] },
  { path: 'employees/:id', component: DetailComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'employees' }
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      @if (loggedIn()) {
        <header class="topbar">
          <div class="topbar-left">
            <a class="brand" routerLink="/employees">
              <span class="brand-mark" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </span>
              <span>
                PeopleHub
                <span class="brand-sub">Employee Directory</span>
              </span>
            </a>

            <nav class="topnav" aria-label="Main navigation">
              <a class="nav-link" routerLink="/employees" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="7" height="7" x="3" y="3" rx="1"/>
                  <rect width="7" height="7" x="14" y="3" rx="1"/>
                  <rect width="7" height="7" x="14" y="14" rx="1"/>
                  <rect width="7" height="7" x="3" y="14" rx="1"/>
                </svg>
                Directory
              </a>
              <a class="nav-link" routerLink="/employees/add" routerLinkActive="active">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <line x1="19" x2="19" y1="8" y2="14"/>
                  <line x1="22" x2="16" y1="11" y2="11"/>
                </svg>
                Add Employee
              </a>
            </nav>
          </div>

          <div class="topbar-right">
            <span class="user-pill">
              <span class="user-dot">HR</span>
              Signed in
            </span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="logout()">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" x2="9" y1="12" y2="12"/>
              </svg>
              Sign out
            </button>
          </div>
        </header>
        <main class="main-container">
          <router-outlet />
        </main>
      } @else {
        <router-outlet />
      }
    </div>
  `
})
class AppComponent {
  private router = inject(Router);
  loggedIn() { return !!localStorage.getItem('token'); }
  logout() { localStorage.removeItem('token'); this.router.navigate(['/login']); }
}

bootstrapApplication(AppComponent, {
  providers: [provideRouter(routes), provideHttpClient(withInterceptors([authInterceptor]))]
}).catch(err => console.error(err));
