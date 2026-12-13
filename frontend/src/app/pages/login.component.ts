import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, errorText } from '../api.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-page">
      <section class="login-hero">
        <div class="brand" style="color: #fff; position: relative; z-index: 1;">
          <span class="brand-mark" style="background: rgba(255,255,255,0.16); box-shadow: none;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </span>
          <span>PeopleHub</span>
        </div>

        <div class="login-hero-content">
          <h1>Manage your people directory with clarity and speed.</h1>
          <p>
            Search, sort, and maintain employee records, departments, compensation, and status
            from one clean workspace.
          </p>
          <ul class="hero-points">
            <li>
              <span class="hero-check">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </span>
              Multi-column sorting across name, department, salary, and joining date
            </li>
            <li>
              <span class="hero-check">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </span>
              Instant filtering by status, department, gender, or employee ID
            </li>
            <li>
              <span class="hero-check">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </span>
              Streamlined onboarding, profile inspection, and record updates
            </li>
          </ul>
        </div>

        <div style="position: relative; z-index: 1; font-size: 12.5px; color: rgba(226,232,240,0.75);">
          PeopleHub Workforce Workspace
        </div>
      </section>

      <section class="login-panel">
        <form class="login-card" [formGroup]="form" (ngSubmit)="submit()">
          <h2>Welcome back</h2>
          <p class="subtitle">Sign in with your account credentials to continue.</p>

          @if (error) {
            <div class="alert alert-error" style="margin-bottom: 18px;">
              <span>{{ error }}</span>
              <button type="button" class="alert-close" (click)="error = ''" aria-label="Dismiss error">&times;</button>
            </div>
          }

          <div class="field" style="margin-bottom: 16px;">
            <label for="login-input">Username or email <span class="req">*</span></label>
            <input
              id="login-input"
              class="input-control"
              [class.is-invalid]="invalid('login')"
              formControlName="login"
              placeholder="e.g. admin@company.com"
              autocomplete="username"
            >
            @if (invalid('login')) {
              <span class="field-error">Username or email is required.</span>
            }
          </div>

          <div class="field" style="margin-bottom: 22px;">
            <label for="password-input">Password <span class="req">*</span></label>
            <div class="input-with-btn">
              <input
                id="password-input"
                class="input-control"
                [class.is-invalid]="invalid('password')"
                [type]="showPassword ? 'text' : 'password'"
                formControlName="password"
                placeholder="Enter your password"
                autocomplete="current-password"
              >
              <button
                type="button"
                class="input-eye"
                (click)="showPassword = !showPassword"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
              >
                @if (showPassword) {
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" x2="23" y1="1" y2="23"/>
                  </svg>
                } @else {
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                }
              </button>
            </div>
            @if (invalid('password')) {
              <span class="field-error">Password must be at least 6 characters.</span>
            }
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; height: 42px;" [disabled]="submitting">
            {{ submitting ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>
      </section>
    </div>
  `
})
export class LoginComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  error = '';
  showPassword = false;
  submitting = false;

  form = inject(FormBuilder).nonNullable.group({
    login: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  invalid(name: 'login' | 'password') {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error = '';
    this.submitting = true;
    this.api.login(this.form.getRawValue()).subscribe({
      next: res => {
        this.submitting = false;
        localStorage.setItem('token', res.token);
        this.router.navigate(['/employees']);
      },
      error: err => {
        this.submitting = false;
        this.error = errorText(err);
      }
    });
  }
}
