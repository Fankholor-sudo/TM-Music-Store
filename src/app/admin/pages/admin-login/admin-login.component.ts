import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-wrap">
      <mat-card class="login-card">
        <div class="login-card__brand">
          <img src="/images/logo/logo-black.png" alt="MusoHive" />
          <span class="login-card__console">Console</span>
        </div>
        <h1>Administrator sign in</h1>
        <p class="login-card__hint">Authorised staff only.</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline" class="login-card__field">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="username" required />
            <mat-icon matPrefix>mail</mat-icon>
            @if (form.controls.email.touched && form.controls.email.hasError('required')) {
              <mat-error>Email is required</mat-error>
            } @else if (form.controls.email.touched && form.controls.email.hasError('email')) {
              <mat-error>Enter a valid email</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline" class="login-card__field">
            <mat-label>Password</mat-label>
            <input
              matInput
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              required
            />
            <mat-icon matPrefix>lock</mat-icon>
            <button
              mat-icon-button
              matSuffix
              type="button"
              (click)="showPassword.set(!showPassword())"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            >
              <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            @if (form.controls.password.touched && form.controls.password.hasError('required')) {
              <mat-error>Password is required</mat-error>
            }
          </mat-form-field>

          @if (error()) {
            <div class="login-card__error" role="alert">
              <mat-icon>error_outline</mat-icon>
              <span>{{ error() }}</span>
            </div>
          }

          <button
            mat-flat-button
            class="login-card__submit"
            type="submit"
            [disabled]="submitting()"
          >
            @if (submitting()) {
              <mat-spinner diameter="20" />
              <span>Signing in…</span>
            } @else {
              <span>Sign in</span>
            }
          </button>
        </form>

        <a class="login-card__back" routerLink="/" target="_blank" rel="noopener">
          <mat-icon>arrow_back</mat-icon> Back to store
        </a>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .login-wrap {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #1a1f24;
        padding: 24px;
      }
      .login-card {
        width: 100%;
        max-width: 400px;
        padding: 32px 28px;
        border-radius: 12px;
      }
      .login-card__brand {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 20px;
      }
      .login-card__brand img {
        width: 120px;
        display: block;
      }
      .login-card__console {
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #00796b;
        border: 1px solid #b2dfdb;
        border-radius: 4px;
        padding: 2px 6px;
      }
      h1 {
        font-size: 1.25rem;
        font-weight: 600;
        margin: 0 0 4px;
      }
      .login-card__hint {
        color: #5a6572;
        font-size: 0.85rem;
        margin: 0 0 20px;
      }
      .login-card__field {
        width: 100%;
      }
      .login-card__error {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #fdecea;
        color: #b71c1c;
        border: 1px solid #f5c6c2;
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 0.85rem;
        margin-bottom: 16px;
      }
      .login-card__submit {
        width: 100%;
        height: 44px;
        background: var(--tm-primary, #00796b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .login-card__back {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 20px;
        font-size: 0.85rem;
        color: #5a6572;
        text-decoration: none;
      }
      .login-card__back:hover {
        color: var(--tm-primary, #00796b);
      }
    `,
  ],
})
export class AdminLoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AdminAuthService);
  private router = inject(Router);

  showPassword = signal(false);
  submitting = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).then((result) => {
      this.submitting.set(false);
      if (result.ok) {
        this.router.navigate(['/mh-console']);
      } else {
        this.error.set(result.error ?? 'Could not sign in');
      }
    });
  }
}
