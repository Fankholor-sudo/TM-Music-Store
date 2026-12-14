import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
    <mat-sidenav-container
      class="admin-shell"
      [class.admin-shell--dark]="isDarkMode()"
    >
      <mat-sidenav
        #drawer
        class="admin-sidenav"
        [mode]="isMobile() ? 'over' : 'side'"
        [opened]="!isMobile()"
        [fixedInViewport]="isMobile()"
        [fixedTopGap]="0"
        [fixedBottomGap]="0"
      >
        <div class="admin-sidenav__inner">

          <div class="admin-sidenav__brand">
            <img
              [src]="isDarkMode()
                ? '/images/logo/logo-light.png'
                : '/images/logo/logo-black.png'"
              alt="MusoHive"
            />

            <span class="admin-sidenav__console">CONSOLE</span>
          </div>

          <div class="admin-sidenav__section-label">
            WORKSPACE
          </div>

          <mat-nav-list class="admin-nav">
            <a
              mat-list-item
              routerLink="/mh-console"
              routerLinkActive="active-link"
              [routerLinkActiveOptions]="{ exact: true }"
              (click)="closeMobileNav(drawer)"
            >
              <mat-icon matListItemIcon>space_dashboard</mat-icon>
              <span matListItemTitle>Dashboard</span>
            </a>

            <a
              mat-list-item
              routerLink="/mh-console/products"
              routerLinkActive="active-link"
              (click)="closeMobileNav(drawer)"
            >
              <mat-icon matListItemIcon>inventory_2</mat-icon>
              <span matListItemTitle>Products</span>
            </a>

            <a
              mat-list-item
              routerLink="/mh-console/orders"
              routerLinkActive="active-link"
              (click)="closeMobileNav(drawer)"
            >
              <mat-icon matListItemIcon>receipt_long</mat-icon>
              <span matListItemTitle>Orders</span>
            </a>
          </mat-nav-list>

          <div class="admin-sidenav__section-label admin-sidenav__section-label--second">
            STORE
          </div>

          <mat-nav-list class="admin-nav">
          <a
            mat-list-item
            class="storefront-link"
            routerLink="/"
            target="_blank"
            rel="noopener"
          >
            <mat-icon matListItemIcon>storefront</mat-icon>
            <span matListItemTitle>View storefront</span>
          </a>
          </mat-nav-list>

          <div class="admin-sidenav__spacer"></div>

          <div class="admin-sidenav__help">
            <div class="admin-sidenav__help-icon">
              <mat-icon>headphones</mat-icon>
            </div>
            <div class="admin-sidenav__help-text">
              <strong>Need a hand?</strong>
              <span>Manage your store with ease.</span>
            </div>
          </div>

          <div class="admin-sidenav__footer">
            <div class="admin-sidenav__version">
              <span class="status-dot"></span>
              <span>MusoHive Console</span>
              <span class="version-number">v1.0</span>
            </div>
          </div>
        </div>
      </mat-sidenav>

      <mat-sidenav-content class="admin-main">

        <mat-toolbar class="admin-toolbar">
          @if (isMobile()) {
            <button
              mat-icon-button
              class="toolbar-icon"
              (click)="drawer.toggle()"
              aria-label="Open navigation"
            >
              <mat-icon>menu</mat-icon>
            </button>
          }

          <div class="toolbar-heading">
            <span class="toolbar-heading__eyebrow">
              MUSOHIVE STORE MANAGEMENT
            </span>
            <span class="toolbar-heading__title">
              Console
            </span>
          </div>

          <div class="toolbar-spacer"></div>

          <button
            mat-icon-button
            class="toolbar-icon"
            (click)="toggleTheme()"
            [matTooltip]="isDarkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
            [attr.aria-label]="isDarkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
          >
            <mat-icon>
              {{ isDarkMode() ? 'light_mode' : 'dark_mode' }}
            </mat-icon>
          </button>

          <div class="toolbar-divider"></div>

          <div class="toolbar-profile">
            <div class="toolbar-profile__avatar">
              <mat-icon>person</mat-icon>
            </div>
            <div class="toolbar-profile__details">
              <span class="toolbar-profile__name">Administrator</span>
              <span class="toolbar-profile__email">
                {{ auth.user()?.email }}
              </span>
            </div>
          </div>

          <button
            mat-icon-button
            class="toolbar-icon toolbar-logout"
            (click)="logout()"
            aria-label="Log out"
            matTooltip="Log out"
          >
            <mat-icon>logout</mat-icon>
          </button>

        </mat-toolbar>

        <main class="admin-content">
          <router-outlet />
        </main>

        <footer class="admin-page-footer">
          <span>© {{ currentYear }} MusoHive</span>
          <span>Made for music lovers.</span>
        </footer>

      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      font-family: 'Inter', sans-serif;
    }

    .admin-shell {
      --admin-bg: #f5f7f7;
      --admin-surface: #ffffff;
      --admin-surface-hover: #f1f6f5;
      --admin-text: #17252b;
      --admin-muted: #718087;
      --admin-border: #e7eceb;
      --admin-accent: #087f70;
      --admin-accent-soft: #e5f3ef;

      height: 100vh;
      height: 100dvh;
      background: var(--admin-bg);
      color: var(--admin-text);
    }

    .admin-shell--dark {
      --admin-bg: #111a1e;
      --admin-surface: #19262b;
      --admin-surface-hover: #24363b;
      --admin-text: #edf4f3;
      --admin-muted: #9aabad;
      --admin-border: #2b3c40;
      --admin-accent: #56c9b1;
      --admin-accent-soft: #203c38;
    }

    /* Sidebar */

    .admin-sidenav {
      width: 272px;
      background: var(--admin-surface);
      color: var(--admin-text);
      border-right: 1px solid var(--admin-border);
    }

    .admin-sidenav__inner {
      height: 100%;
      min-height: 100%;
      display: flex;
      flex-direction: column;
      padding: 0 16px;
      box-sizing: border-box;
    }

    .admin-sidenav__brand {
      min-height: 94px;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0 8px;
      border-bottom: 1px solid var(--admin-border);
      margin-bottom: 28px;
    }

    .admin-sidenav__brand img {
      width: 132px;
      max-height: 45px;
      object-fit: contain;
      object-position: left center;
    }

    .admin-sidenav__console {
      color: var(--admin-accent);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.2px;
      border: 1px solid var(--admin-border);
      border-radius: 5px;
      padding: 5px 6px;
    }

    .admin-sidenav__section-label {
      padding: 0 12px;
      margin-bottom: 10px;
      color: var(--admin-muted);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.4px;
    }

    .admin-sidenav__section-label--second {
      margin-top: 28px;
    }

    .admin-nav {
      padding: 0;
    }

    .admin-nav a {
      margin: 4px 0;
      border-radius: 9px;
      color: var(--admin-muted);
      font-size: 13px;
      font-weight: 500;
      transition: background .2s ease, color .2s ease;
    }

    .admin-nav a:hover {
      background: var(--admin-surface-hover);
      color: var(--admin-text);
    }

    .admin-nav a.active-link {
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
      font-weight: 700;
    }

    .admin-nav a mat-icon[matListItemIcon] {
      color: inherit;
      opacity: .9;
    }

    .admin-sidenav__spacer {
      flex: 1;
      min-height: 28px;
    }

    .admin-sidenav__help {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 15px 12px;
      border-radius: 12px;
      background: var(--admin-surface-hover);
      margin-bottom: 18px;
    }

    .admin-sidenav__help-icon {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      border-radius: 10px;
      color: var(--admin-accent);
      background: var(--admin-accent-soft);
    }

    .admin-sidenav__help-text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .admin-sidenav__help-text strong {
      font-size: 11px;
      color: var(--admin-text);
    }

    .admin-sidenav__help-text span {
      font-size: 10px;
      color: var(--admin-muted);
    }

    .admin-sidenav__footer {
      border-top: 1px solid var(--admin-border);
      padding: 17px 8px;
    }

    .admin-sidenav__version {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--admin-muted);
      font-size: 10px;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #27ae83;
      box-shadow: 0 0 0 3px rgba(39, 174, 131, .12);
    }

    .version-number {
      margin-left: auto;
      opacity: .7;
    }

    /* Main area and toolbar */

    .admin-main {
      background: var(--admin-bg);
      color: var(--admin-text);
    }

    .admin-toolbar {
      height: 78px;
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      gap: 14px;
      padding: 0 34px;
      background: var(--admin-surface);
      color: var(--admin-text);
      border-bottom: 1px solid var(--admin-border);
    }

    .toolbar-heading {
      display: flex;
      flex-direction: column;
      gap: 4px;
      line-height: 1.2;
    }

    .toolbar-heading__eyebrow {
      font-size: 9px;
      letter-spacing: 1.3px;
      font-weight: 700;
      color: var(--admin-muted);
    }

    .toolbar-heading__title {
      font-size: 17px;
      font-weight: 750;
      color: var(--admin-text);
    }

    .toolbar-spacer {
      flex: 1;
    }

    .toolbar-icon {
      color: var(--admin-muted);
    }

    .toolbar-icon:hover {
      background: var(--admin-surface-hover);
      color: var(--admin-accent);
    }

    .toolbar-divider {
      height: 32px;
      width: 1px;
      background: var(--admin-border);
      margin: 0 5px;
    }

    .toolbar-profile {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }

    .toolbar-profile__avatar {
      width: 38px;
      height: 38px;
      display: grid;
      place-items: center;
      border-radius: 12px;
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
    }

    .toolbar-profile__details {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-width: 0;
      line-height: 1.2;
    }

    .toolbar-profile__name {
      font-size: 11px;
      font-weight: 700;
      color: var(--admin-text);
      line-height: 1.2;
    }

    .toolbar-profile__email {
      max-width: 190px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 10px;
      color: var(--admin-muted);
      line-height: 1.2;
    }

    .admin-content {
      width: 100%;
      max-width: 1600px;
      min-height: calc(100vh - 140px);
      margin: 0 auto;
      padding: 34px;
      box-sizing: border-box;
    }

    .admin-page-footer {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 34px;
      border-top: 1px solid var(--admin-border);
      color: var(--admin-muted);
      font-size: 10px;
    }

    .admin-shell--dark .mat-drawer,
    .admin-shell--dark .mat-mdc-list-item,
    .admin-shell--dark .mat-mdc-list-item .mdc-list-item__primary-text {
      color: var(--admin-text) !important;
    }

    /* Tablet */
    @media (max-width: 1024px) {
      .admin-sidenav {
        width: 248px;
      }

      .admin-toolbar {
        padding: 0 24px;
      }

      .admin-content {
        padding: 26px 24px;
      }
    }

    /* Mobile */
    @media (max-width: 768px) {
      .admin-sidenav {
        width: min(290px, 85vw);
      }

      .admin-toolbar {
        height: 66px;
        padding: 0 12px;
        gap: 8px;
      }

      .toolbar-heading__eyebrow {
        font-size: 8px;
      }

      .toolbar-heading__title {
        font-size: 15px;
      }

      .toolbar-profile__details,
      .toolbar-divider {
        display: none;
      }

      .toolbar-profile__avatar {
        width: 34px;
        height: 34px;
      }

      .toolbar-logout {
        margin-left: 0;
      }

      .admin-content {
        min-height: calc(100dvh - 120px);
        padding: 22px 16px;
      }

      .admin-page-footer {
        padding: 14px 16px;
        font-size: 9px;
      }
    }

    @media (max-width: 380px) {
      .toolbar-heading__eyebrow {
        display: none;
      }

      .admin-content {
        padding: 18px 12px;
      }
    }
  `],
})
export class AdminLayoutComponent {
  readonly auth = inject(AdminAuthService);

  private readonly router = inject(Router);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly isMobile = signal(false);
  readonly isDarkMode = signal(false);
  readonly currentYear = new Date().getFullYear();

  constructor() {
    this.breakpointObserver
      .observe('(max-width: 768px)')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        this.isMobile.set(result.matches);
      });

    if (isPlatformBrowser(this.platformId)) {
      this.isDarkMode.set(
        localStorage.getItem('mh-admin-theme') === 'dark'
      );
    }
  }

  toggleTheme(): void {
    const nextTheme = !this.isDarkMode();

    this.isDarkMode.set(nextTheme);

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(
        'mh-admin-theme',
        nextTheme ? 'dark' : 'light'
      );
    }
  }

  closeMobileNav(drawer: { close: () => void }): void {
    if (this.isMobile()) {
      drawer.close();
    }
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.router.navigate(['/mh-console/login']);
  }
}
