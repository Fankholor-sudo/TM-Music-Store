import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminAuthService } from '@/app/admin/services/admin-auth.service';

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
      <!-- Decorative background -->
      <div class="login-glow login-glow--one" aria-hidden="true"></div>
      <div class="login-glow login-glow--two" aria-hidden="true"></div>
      <div class="login-grid" aria-hidden="true"></div>

      <main class="login-content">
        <mat-card class="login-card">

          <!-- Branding -->
          <div class="login-brand">
            <img
              src="/images/logo/logo-black.png"
              alt="MusoHive"
            />
          </div>
          <span class="login-console">Console</span>

          <!-- Heading -->
          <div class="login-heading">
            <div class="login-icon">
              <mat-icon>lock_person</mat-icon>
            </div>
            <h1>Welcome back</h1>
          </div>
        
          <p class="login-p">Sign in to manage your MusoHive store.</p>

          <!-- Login form -->
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>

            <mat-form-field
              appearance="outline"
              class="login-field"
            >
              <mat-label>Email address</mat-label>

              <mat-icon matPrefix>mail_outline</mat-icon>

              <input
                matInput
                type="email"
                formControlName="email"
                autocomplete="username"
                placeholder="admin@example.com"
                required
              />

              @if (
                form.controls.email.touched &&
                form.controls.email.hasError('required')
              ) {
                <mat-error>Email is required</mat-error>
              } @else if (
                form.controls.email.touched &&
                form.controls.email.hasError('email')
              ) {
                <mat-error>Please enter a valid email address</mat-error>
              }
            </mat-form-field>

            <mat-form-field
              appearance="outline"
              class="login-field"
            >
              <mat-label>Password</mat-label>

              <mat-icon matPrefix>lock_outline</mat-icon>

              <input
                matInput
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
                placeholder="Enter your password"
                required
              />

              <button
                mat-icon-button
                matSuffix
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="
                  showPassword() ? 'Hide password' : 'Show password'
                "
              >
                <mat-icon>
                  {{ showPassword() ? 'visibility_off' : 'visibility' }}
                </mat-icon>
              </button>

              @if (
                form.controls.password.touched &&
                form.controls.password.hasError('required')
              ) {
                <mat-error>Password is required</mat-error>
              }
            </mat-form-field>

            <!-- Error message -->
            @if (error()) {
              <div class="login-error" role="alert">
                <mat-icon>error_outline</mat-icon>
                <span>{{ error() }}</span>
              </div>
            }

            <!-- Submit -->
            <button
              mat-flat-button
              class="login-submit"
              type="submit"
              [disabled]="submitting()"
            >
              @if (submitting()) {
                <span class="login-submit__content">
                  <mat-spinner diameter="20"></mat-spinner>
                  Signing in...
                </span>
              } @else {
                <span class="login-submit__content">
                  Sign in to Console
                  <mat-icon iconPositionEnd>arrow_forward</mat-icon>
                </span>
              }
            </button>
          </form>

          <!-- Back to store -->
          <a class="login-back" routerLink="/">
            <mat-icon>arrow_back</mat-icon>
            <span>Back to MusoHive store</span>
          </a>

        </mat-card>

        <!-- Footer -->
        <div class="login-footer">
          <mat-icon>verified_user</mat-icon>
          <span>Secure administrator access</span>
        </div>
      </main>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }

      .login-wrap {
        min-height: 100vh;
        min-height: 100svh;
        width: 100%;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px 20px;
        background:
          radial-gradient(
            ellipse at 50% 0%,
            #263a3c 0%,
            transparent 55%
          ),
          linear-gradient(145deg, #11191d, #192329 55%, #101719);
      }

      .login-glow {
        position: absolute;
        border-radius: 50%;
        filter: blur(90px);
        pointer-events: none;
        z-index: -1;
      }

      .login-glow--one {
        width: 350px;
        height: 350px;
        background: rgba(0, 150, 130, 0.17);
        top: -120px;
        left: -100px;
      }

      .login-glow--two {
        width: 300px;
        height: 300px;
        background: rgba(0, 121, 107, 0.13);
        bottom: -100px;
        right: -80px;
      }

      .login-grid {
        position: absolute;
        inset: 0;
        z-index: -1;
        opacity: 0.12;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
        background-size: 48px 48px;
        mask-image: linear-gradient(
          to bottom,
          transparent,
          black 25%,
          black 75%,
          transparent
        );
      }

      .login-content {
        width: 100%;
        max-width: 440px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 22px;
      }

      .login-card {
        width: 100%;
        box-sizing: border-box;
        padding: 42px 38px 32px;
        border-radius: 22px;
        background: #ffffff;
        border: 1px solid rgba(255,255,255,0.65);
        box-shadow:
          0 30px 90px rgba(0,0,0,0.30),
          0 8px 25px rgba(0,0,0,0.12);
      }

      .login-brand {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .login-brand img {
        width: 142px;
        height: auto;
        object-fit: contain;
        display: block;
      }

      .login-console {
        align-self: center;
        font-size: 0.65rem;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: #087f70;
        background: #e8f5f2;
        border: 1px solid #cce8e2;
        padding: 2px 25px;
        border-radius: 6px;
      }

      .login-heading {
        display: flex;
        flex-direction: row;
        align-items: center;
        margin-top: 1rem;
        margin-bottom: 0;
      }

      .login-icon {
        width: 32px;
        height: 32px;
        border-radius: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #e9f5f2;
        color: #087f70;
      }

      .login-icon mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }

      .login-heading h1 {
        margin-left: 9px;
        font-size: 1.5rem;
        line-height: 1.2;
        font-weight: 750;
        letter-spacing: -0.045em;
        color: #18252a;
      }

      .login-p {
        color: #718087;
        font-size: 0.92rem;
        line-height: 1.5;
        margin: 4px 0 20px;
      }

      .login-field {
        display: block;
        width: 100%;
        margin-bottom: 9px;
      }

      .login-field mat-icon[matPrefix] {
        color: #849399;
        margin-right: 10px;
      }

      .login-submit {
        width: 100%;
        min-height: 52px;
        border-radius: 10px;
        margin-top: 10px;
        background: #087f70 !important;
        color: #ffffff !important;
        font-size: 0.95rem;
        font-weight: 650;
        letter-spacing: 0.01em;
        box-shadow: 0 7px 18px rgba(8,127,112,0.20);
        transition:
          background 0.2s ease,
          transform 0.2s ease,
          box-shadow 0.2s ease;
      }

      .login-submit:hover:not(:disabled) {
        background: #066b5e !important;
        box-shadow: 0 10px 24px rgba(8,127,112,0.27);
        transform: translateY(-1px);
      }

      .login-submit:disabled {
        opacity: 0.7;
      }

      .login-submit mat-icon {
        margin-left: 9px;
        font-size: 19px;
        width: 19px;
        height: 19px;
      }

      .login-error {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        margin: 3px 0 12px;
        border-radius: 9px;
        background: #fff0ef;
        border: 1px solid #f4d1ce;
        color: #b42318;
        font-size: 0.84rem;
        line-height: 1.5;
      }

      .login-error mat-icon {
        flex-shrink: 0;
        font-size: 19px;
        width: 19px;
        height: 19px;
      }

      .login-submit__content {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
      }

      .login-submit__content mat-icon {
        margin: 0;
      }

      .login-back {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-top: 27px;
        color: #75838a;
        text-decoration: none;
        font-size: 0.86rem;
        font-weight: 550;
        transition: color 0.2s ease;
      }

      .login-back:hover {
        color: #087f70;
      }

      .login-back mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .login-footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        color: rgba(255,255,255,0.57);
        font-size: 0.78rem;
        letter-spacing: 0.025em;
      }

      .login-footer mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        color: #40b5a2;
      }

      @media (max-width: 480px) {
        .login-wrap {
          padding: 22px 16px;
        }

        .login-content {
          max-width: 100%;
          gap: 19px;
        }

        .login-card {
          padding: 32px 23px 27px;
          border-radius: 18px;
        }

        .login-brand {
          margin-bottom: 31px;
        }

        .login-brand img {
          width: 125px;
        }
      }

      @media (max-width: 350px) {
        .login-card {
          padding: 27px 17px 23px;
        }

        .login-brand {
          gap: 8px;
        }

        .login-brand img {
          width: 112px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .login-submit,
        .login-back {
          transition: none;
        }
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

  async submit(): Promise<void> {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    try {
      const { email, password } = this.form.getRawValue();

      const result = await this.auth.login(email.trim(), password);

      if (result.ok) {
        await this.router.navigate(['/mh-console']);
      } else {
        this.error.set(result.error ?? 'Could not sign in');
      }
    } catch {
      this.error.set('Something went wrong. Please try again.');
    } finally {
      this.submitting.set(false);
    }
  }
}