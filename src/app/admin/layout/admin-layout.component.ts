import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AdminAuthService } from '../services/admin-auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatToolbarModule,
    MatTooltipModule,
  ],
  template: `
    <mat-sidenav-container class="admin-shell">
      <mat-sidenav
        #drawer
        class="admin-sidenav"
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile()"
        [fixedInViewport]="isMobile()"
      >
        <div class="admin-sidenav__brand">
          <img src="/images/logo/logo-light.png" alt="MusoHive" />
          <span class="admin-sidenav__console">Console</span>
        </div>
        <mat-nav-list>
          <a mat-list-item routerLink="/mh-console" routerLinkActive="active-link" (click)="drawer.close()">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Dashboard</span>
          </a>
          <a mat-list-item routerLink="/mh-console/products" routerLinkActive="active-link" (click)="drawer.close()">
            <mat-icon matListItemIcon>inventory_2</mat-icon>
            <span matListItemTitle>Products</span>
          </a>
          <a mat-list-item routerLink="/mh-console/orders" routerLinkActive="active-link" (click)="drawer.close()">
            <mat-icon matListItemIcon>receipt_long</mat-icon>
            <span matListItemTitle>Orders</span>
          </a>
        </mat-nav-list>
        <div class="admin-sidenav__spacer"></div>
        <div class="admin-sidenav__footer">
          <a mat-button routerLink="/" target="_blank" rel="noopener">
            <mat-icon>storefront</mat-icon> View store
          </a>
        </div>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="admin-toolbar">
          @if (isMobile()) {
            <button mat-icon-button (click)="drawer.toggle()" aria-label="Toggle menu">
              <mat-icon>menu</mat-icon>
            </button>
          }
          <div class="admin-toolbar__spacer"></div>
          <span class="admin-toolbar__user">{{ auth.user()?.email }}</span>
          <button
            mat-icon-button
            (click)="logout()"
            aria-label="Log out"
            matTooltip="Log out"
          >
            <mat-icon>logout</mat-icon>
          </button>
        </mat-toolbar>
        <div class="admin-content">
          <router-outlet />
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .admin-shell {
        min-height: 100vh;
        background: #f4f6f8;
      }
      .admin-sidenav {
        width: 240px;
        background: #1a1f24;
        color: #c4ccd4;
        display: flex;
        flex-direction: column;
      }
      .admin-sidenav__brand {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 20px 16px;
      }
      .admin-sidenav__brand img {
        width: 110px;
        display: block;
      }
      .admin-sidenav__console {
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #4dd0b1;
        border: 1px solid #2c5d54;
        border-radius: 4px;
        padding: 2px 6px;
      }
      .admin-sidenav mat-nav-list a {
        color: inherit;
      }
      .admin-sidenav__spacer {
        flex: 1;
      }
      .admin-sidenav__footer {
        padding: 12px 8px;
        border-top: 1px solid #2a3038;
      }
      .admin-toolbar {
        background: #fff;
        border-bottom: 1px solid #e2e6ea;
        position: sticky;
        top: 0;
        z-index: 10;
      }
      .admin-toolbar__spacer {
        flex: 1;
      }
      .admin-toolbar__user {
        font-size: 0.85rem;
        color: #5a6572;
        margin-right: 8px;
      }
      .admin-content {
        padding: 24px;
        max-width: 1200px;
      }
      @media (max-width: 600px) {
        .admin-content {
          padding: 16px;
        }
        .admin-toolbar__user {
          display: none;
        }
      }
    `,
  ],
})
export class AdminLayoutComponent {
  readonly auth = inject(AdminAuthService);
  private router = inject(Router);

  isMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth <= 768;
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.router.navigate(['/mh-console/login']);
  }
}
