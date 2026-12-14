import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  AdminDataService,
  DashboardStats,
  AdminOrderRow,
  ORDER_STATUS_LABELS,
} from '@/app/admin/services/admin-data.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="dashboard">

      <!-- Welcome section -->
      <section class="welcome-section">
        <div class="welcome-section__content">
          <div class="welcome-eyebrow">
            <span class="welcome-dot"></span>
            STORE OVERVIEW
          </div>

          <h1>Welcome to your dashboard.</h1>

          <p>
            Here's what's happening with your MusoHive store.
            Let's make today productive.
          </p>

          <div class="welcome-date">
            <mat-icon>calendar_today</mat-icon>
            {{ today | date: 'EEEE, d MMMM y' }}
          </div>
        </div>

        <div class="welcome-section__actions">
          <a
            mat-stroked-button
            class="welcome-secondary-action"
            routerLink="/mh-console/orders"
          >
            <mat-icon>receipt_long</mat-icon>
            View orders
          </a>

          <a
            mat-flat-button
            class="welcome-primary-action"
            routerLink="/mh-console/products/new"
          >
            <mat-icon>add</mat-icon>
            Add product
          </a>
        </div>

        <div class="welcome-decoration">
          <mat-icon>graphic_eq</mat-icon>
        </div>
      </section>

      @if (loading()) {
        <div class="state-card">
          <mat-spinner diameter="36"></mat-spinner>
          <p>Preparing your store overview...</p>
        </div>
      } @else if (error()) {
        <div class="state-card state-card--error">
          <div class="state-icon state-icon--error">
            <mat-icon>error_outline</mat-icon>
          </div>
          <h3>We couldn't load your dashboard</h3>
          <p>{{ error() }}</p>
          <button mat-flat-button class="retry-button" (click)="load()">
            <mat-icon>refresh</mat-icon>
            Try again
          </button>
        </div>
      } @else if (stats()) {

        <!-- Statistics -->
        <section class="section-block">
          <div class="section-heading">
            <div>
              <span class="section-eyebrow">AT A GLANCE</span>
              <h2>Store performance</h2>
              <p>Your store's key numbers in one place.</p>
            </div>
          </div>

          <div class="stats-grid">

            <article class="stat-card stat-card--products">
              <div class="stat-card__top">
                <div class="stat-icon">
                  <mat-icon>inventory_2</mat-icon>
                </div>
                <span class="stat-caption">CATALOGUE</span>
              </div>

              <div class="stat-card__value">
                {{ stats()!.totalProducts | number }}
              </div>

              <div class="stat-card__bottom">
                <span class="stat-label">Total products</span>
                <span class="stat-description">Store listings</span>
              </div>
            </article>

            <article class="stat-card stat-card--orders">
              <div class="stat-card__top">
                <div class="stat-icon">
                  <mat-icon>shopping_bag</mat-icon>
                </div>
                <span class="stat-caption">SALES ACTIVITY</span>
              </div>

              <div class="stat-card__value">
                {{ stats()!.totalOrders | number }}
              </div>

              <div class="stat-card__bottom">
                <span class="stat-label">Total orders</span>
                <span class="stat-description">All-time orders</span>
              </div>
            </article>

            <article class="stat-card stat-card--pending">
              <div class="stat-card__top">
                <div class="stat-icon">
                  <mat-icon>schedule</mat-icon>
                </div>
                <span class="stat-caption">NEEDS ATTENTION</span>
              </div>

              <div class="stat-card__value">
                {{ stats()!.pendingOrders | number }}
              </div>

              <div class="stat-card__bottom">
                <span class="stat-label">Pending orders</span>
                <span class="stat-description">Awaiting action</span>
              </div>
            </article>

            <article class="stat-card stat-card--processing">
              <div class="stat-card__top">
                <div class="stat-icon">
                  <mat-icon>local_shipping</mat-icon>
                </div>
                <span class="stat-caption">FULFILMENT</span>
              </div>

              <div class="stat-card__value">
                {{ stats()!.processingOrders | number }}
              </div>

              <div class="stat-card__bottom">
                <span class="stat-label">Processing orders</span>
                <span class="stat-description">Being prepared</span>
              </div>
            </article>

            <article class="stat-card stat-card--delivered">
              <div class="stat-card__top">
                <div class="stat-icon">
                  <mat-icon>task_alt</mat-icon>
                </div>
                <span class="stat-caption">COMPLETED</span>
              </div>

              <div class="stat-card__value">
                {{ stats()!.deliveredOrders | number }}
              </div>

              <div class="stat-card__bottom">
                <span class="stat-label">Delivered orders</span>
                <span class="stat-description">Successfully delivered</span>
              </div>
            </article>

          </div>
        </section>

        <!-- Main dashboard content -->
        <div class="dashboard-grid">

          <!-- Recent orders -->
          <section class="panel orders-panel">
            <div class="panel-header">
              <div>
                <span class="section-eyebrow">LATEST ACTIVITY</span>
                <h2>Recent orders</h2>
                <p>Keep track of your latest customer purchases.</p>
              </div>

              <a
                mat-button
                class="view-all-link"
                routerLink="/mh-console/orders"
              >
                View all
                <mat-icon>arrow_forward</mat-icon>
              </a>
            </div>

            @if (recentOrders().length === 0) {
              <div class="empty-state">
                <div class="empty-state__icon">
                  <mat-icon>shopping_bag</mat-icon>
                </div>
                <h3>No orders yet</h3>
                <p>New customer orders will appear here.</p>
              </div>
            } @else {
              <div class="orders-list">

                <div class="orders-list__header">
                  <span>ORDER</span>
                  <span>CUSTOMER</span>
                  <span>AMOUNT</span>
                  <span>PAYMENT</span>
                  <span>STATUS</span>
                  <span>DATE</span>
                </div>

                @for (order of recentOrders(); track order.id) {
                  <div class="order-row">

                    <div class="order-cell order-cell--reference">
                      <span class="mobile-label">ORDER</span>
                      <a
                        [routerLink]="['/mh-console/orders', order.id]"
                      >
                        {{ order.reference }}
                        <mat-icon>open_in_new</mat-icon>
                      </a>
                    </div>

                    <div class="order-cell">
                      <span class="mobile-label">CUSTOMER</span>
                      <span class="customer-name">
                        {{ order.first_name }} {{ order.last_name }}
                      </span>
                    </div>

                    <div class="order-cell">
                      <span class="mobile-label">AMOUNT</span>
                      <strong class="order-total">
                        R {{ order.total | number: '1.2-2' }}
                      </strong>
                    </div>

                    <div class="order-cell">
                      <span class="mobile-label">PAYMENT</span>
                      <span
                        class="status-pill"
                        [class.status-pill--paid]="order.payment_status === 'paid'"
                        [class.status-pill--failed]="order.payment_status === 'failed'"
                        [class.status-pill--pending]="order.payment_status === 'pending'"
                      >
                        <span class="status-pill__dot"></span>
                        {{ order.payment_status }}
                      </span>
                    </div>

                    <div class="order-cell">
                      <span class="mobile-label">STATUS</span>
                      <span
                        class="status-pill status-pill--order"
                        [class.status-pill--delivered]="order.order_status === 'delivered'"
                        [class.status-pill--processing]="order.order_status === 'processing'"
                        [class.status-pill--pending]="order.order_status === 'pending'"
                      >
                        {{ statusLabel(order.order_status) }}
                      </span>
                    </div>

                    <div class="order-cell order-cell--date">
                      <span class="mobile-label">DATE</span>
                      {{ order.created_at | date: 'd MMM y' }}
                    </div>

                  </div>
                }
              </div>
            }
          </section>

          <!-- Store overview -->
          <aside class="right-column">

            <section class="panel attention-panel">
              <div class="panel-header panel-header--compact">
                <div>
                  <span class="section-eyebrow">DAILY CHECK-IN</span>
                  <h2>Store overview</h2>
                </div>
                <div class="panel-header__icon">
                  <mat-icon>store</mat-icon>
                </div>
              </div>

              <div class="overview-item">
                <div class="overview-item__icon overview-item__icon--pending">
                  <mat-icon>hourglass_top</mat-icon>
                </div>
                <div class="overview-item__text">
                  <strong>{{ stats()!.pendingOrders }} pending</strong>
                  <span>Orders awaiting attention</span>
                </div>
                <a
                  routerLink="/mh-console/orders"
                  aria-label="View orders"
                >
                  <mat-icon>chevron_right</mat-icon>
                </a>
              </div>

              <div class="overview-item">
                <div class="overview-item__icon overview-item__icon--processing">
                  <mat-icon>local_shipping</mat-icon>
                </div>
                <div class="overview-item__text">
                  <strong>{{ stats()!.processingOrders }} processing</strong>
                  <span>Orders being fulfilled</span>
                </div>
                <a
                  routerLink="/mh-console/orders"
                  aria-label="View orders"
                >
                  <mat-icon>chevron_right</mat-icon>
                </a>
              </div>

              <div class="overview-item">
                <div class="overview-item__icon overview-item__icon--delivered">
                  <mat-icon>check_circle</mat-icon>
                </div>
                <div class="overview-item__text">
                  <strong>{{ stats()!.deliveredOrders }} delivered</strong>
                  <span>Successfully completed</span>
                </div>
                <a
                  routerLink="/mh-console/orders"
                  aria-label="View orders"
                >
                  <mat-icon>chevron_right</mat-icon>
                </a>
              </div>

              <a
                mat-stroked-button
                class="overview-button"
                routerLink="/mh-console/orders"
              >
                Manage orders
                <mat-icon>arrow_forward</mat-icon>
              </a>
            </section>

            <section class="quick-actions">
              <span class="section-eyebrow">SHORTCUTS</span>
              <h2>Quick actions</h2>
              <p>Get things done without the extra clicks.</p>

              <a
                class="quick-action"
                routerLink="/mh-console/products/new"
              >
                <div class="quick-action__icon quick-action__icon--product">
                  <mat-icon>add_box</mat-icon>
                </div>
                <div class="quick-action__text">
                  <strong>Add a product</strong>
                  <span>Create a new listing</span>
                </div>
                <mat-icon class="quick-action__arrow">arrow_forward</mat-icon>
              </a>

              <a
                class="quick-action"
                routerLink="/mh-console/products"
              >
                <div class="quick-action__icon quick-action__icon--catalogue">
                  <mat-icon>inventory_2</mat-icon>
                </div>
                <div class="quick-action__text">
                  <strong>Manage products</strong>
                  <span>Update your catalogue</span>
                </div>
                <mat-icon class="quick-action__arrow">arrow_forward</mat-icon>
              </a>

              <a
                class="quick-action"
                routerLink="/mh-console/orders"
              >
                <div class="quick-action__icon quick-action__icon--orders">
                  <mat-icon>receipt_long</mat-icon>
                </div>
                <div class="quick-action__text">
                  <strong>Manage orders</strong>
                  <span>Review customer purchases</span>
                </div>
                <mat-icon class="quick-action__arrow">arrow_forward</mat-icon>
              </a>
            </section>

          </aside>
        </div>
      }

    </div>
  `,
  styles: [`
    :host {
      display: block;
      color: var(--admin-text, #17252b);
    }

    .dashboard {
      display: flex;
      flex-direction: column;
      gap: 30px;
      width: 100%;
    }

    /* Welcome banner */

    .welcome-section {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      overflow: hidden;
      min-height: 205px;
      padding: 32px 36px;
      border-radius: 18px;
      color: #ffffff;
      background:
        radial-gradient(circle at 90% 20%, rgba(64, 195, 166, .22), transparent 35%),
        linear-gradient(115deg, #142b30 0%, #17483f 60%, #087f70 100%);
      box-sizing: border-box;
    }

    .welcome-section__content {
      position: relative;
      z-index: 1;
      max-width: 570px;
    }

    .welcome-eyebrow {
      display: flex;
      align-items: center;
      gap: 9px;
      color: #9bd8ca;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.8px;
      margin-bottom: 16px;
    }

    .welcome-dot {
      width: 7px;
      height: 7px;
      background: #5de0b8;
      border-radius: 50%;
      box-shadow: 0 0 0 4px rgba(93, 224, 184, .15);
    }

    .welcome-section h1 {
      margin: 0 0 10px;
      font-size: clamp(24px, 3vw, 32px);
      font-weight: 750;
      letter-spacing: -1.1px;
      line-height: 1.2;
    }

    .welcome-section p {
      margin: 0;
      color: #c0d7d1;
      font-size: 13px;
      line-height: 1.7;
    }

    .welcome-date {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 19px;
      color: #d0e7e1;
      font-size: 11px;
    }

    .welcome-date mat-icon {
      width: 16px;
      height: 16px;
      font-size: 16px;
    }

    .welcome-section__actions {
      position: relative;
      z-index: 1;
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .welcome-primary-action {
      background: #ffffff !important;
      color: #087f70 !important;
      border-radius: 9px !important;
      font-size: 11px;
      font-weight: 700;
      min-height: 42px;
    }

    .welcome-secondary-action {
      color: #ffffff !important;
      border-color: rgba(255,255,255,.4) !important;
      border-radius: 9px !important;
      font-size: 11px;
      min-height: 42px;
    }

    .welcome-decoration {
      position: absolute;
      right: 26%;
      bottom: -65px;
      opacity: .06;
      transform: rotate(-15deg);
      pointer-events: none;
    }

    .welcome-decoration mat-icon {
      width: 260px;
      height: 260px;
      font-size: 260px;
    }

    /* Section headings */

    .section-block {
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    .section-heading,
    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .section-eyebrow {
      display: block;
      margin-bottom: 6px;
      color: var(--admin-accent, #087f70);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.4px;
    }

    .section-heading h2,
    .panel-header h2,
    .quick-actions h2 {
      margin: 0;
      color: var(--admin-text);
      font-size: 17px;
      font-weight: 750;
      letter-spacing: -.35px;
    }

    .section-heading p,
    .panel-header p,
    .quick-actions > p {
      margin: 6px 0 0;
      color: var(--admin-muted);
      font-size: 11px;
      line-height: 1.6;
    }

    /* Statistics */

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 14px;
    }

    .stat-card {
      min-width: 0;
      padding: 19px;
      border-radius: 13px;
      background: var(--admin-surface);
      border: 1px solid var(--admin-border);
      transition: transform .2s ease, box-shadow .2s ease;
    }

    .stat-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 9px 24px rgba(20, 40, 40, .07);
    }

    .stat-card__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 22px;
    }

    .stat-icon {
      display: grid;
      place-items: center;
      width: 39px;
      height: 39px;
      border-radius: 11px;
    }

    .stat-icon mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }

    .stat-caption {
      color: var(--admin-muted);
      font-size: 8px;
      font-weight: 800;
      letter-spacing: .9px;
      text-align: right;
    }

    .stat-card__value {
      margin-bottom: 7px;
      color: var(--admin-text);
      font-size: clamp(24px, 2.3vw, 31px);
      font-weight: 800;
      letter-spacing: -1px;
      line-height: 1;
    }

    .stat-card__bottom {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .stat-label {
      color: var(--admin-text);
      font-size: 11px;
      font-weight: 700;
    }

    .stat-description {
      color: var(--admin-muted);
      font-size: 10px;
    }

    .stat-card--products .stat-icon {
      color: #087f70;
      background: #e3f3ee;
    }

    .stat-card--orders .stat-icon {
      color: #3474bd;
      background: #e8f0fc;
    }

    .stat-card--pending .stat-icon {
      color: #c48628;
      background: #fff4df;
    }

    .stat-card--processing .stat-icon {
      color: #8062bc;
      background: #f0eafd;
    }

    .stat-card--delivered .stat-icon {
      color: #26946b;
      background: #e4f5eb;
    }

    /* Main grid */

    .dashboard-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.75fr) minmax(270px, .85fr);
      gap: 20px;
      align-items: start;
    }

    .panel {
      min-width: 0;
      padding: 23px;
      background: var(--admin-surface);
      border: 1px solid var(--admin-border);
      border-radius: 14px;
    }

    .orders-panel {
      overflow: hidden;
    }

    .panel-header {
      margin-bottom: 24px;
    }

    .view-all-link {
      color: var(--admin-accent) !important;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
    }

    .view-all-link mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      margin-left: 5px;
    }

    /* Orders list */

    .orders-list {
      width: 100%;
    }

    .orders-list__header,
    .order-row {
      display: grid;
      grid-template-columns: 1.05fr 1.2fr .85fr .85fr .95fr .8fr;
      align-items: center;
      gap: 12px;
    }

    .orders-list__header {
      padding: 12px 10px;
      border-top: 1px solid var(--admin-border);
      border-bottom: 1px solid var(--admin-border);
      color: var(--admin-muted);
      font-size: 8px;
      font-weight: 800;
      letter-spacing: .8px;
    }

    .order-row {
      min-height: 68px;
      padding: 10px;
      border-bottom: 1px solid var(--admin-border);
      transition: background .15s ease;
    }

    .order-row:last-child {
      border-bottom: 0;
    }

    .order-row:hover {
      background: var(--admin-surface-hover);
    }

    .order-cell {
      min-width: 0;
      overflow-wrap: anywhere;
      color: var(--admin-muted);
      font-size: 10px;
    }

    .order-cell--reference a {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--admin-accent);
      font-size: 10px;
      font-weight: 750;
      text-decoration: none;
    }

    .order-cell--reference a mat-icon {
      width: 12px;
      height: 12px;
      font-size: 12px;
    }

    .customer-name {
      color: var(--admin-text);
      font-weight: 600;
    }

    .order-total {
      color: var(--admin-text);
      font-size: 10px;
      white-space: nowrap;
    }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      max-width: 100%;
      width: fit-content;
      padding: 5px 8px;
      border-radius: 20px;
      background: var(--admin-surface-hover);
      color: var(--admin-muted);
      font-size: 9px;
      font-weight: 700;
      text-transform: capitalize;
    }

    .status-pill__dot {
      width: 6px;
      height: 6px;
      flex-shrink: 0;
      border-radius: 50%;
      background: currentColor;
    }

    .status-pill--paid,
    .status-pill--delivered {
      color: #24845e;
      background: #e5f5ec;
    }

    .status-pill--failed {
      color: #c44c4c;
      background: #fceaea;
    }

    .status-pill--pending {
      color: #a87924;
      background: #fff4df;
    }

    .status-pill--processing {
      color: #6d59ac;
      background: #f0eafd;
    }

    .mobile-label {
      display: none;
    }

    /* Right column */

    .right-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }

    .panel-header--compact {
      margin-bottom: 14px;
    }

    .panel-header__icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
    }

    .overview-item {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 15px 0;
      border-bottom: 1px solid var(--admin-border);
    }

    .overview-item__icon {
      display: grid;
      place-items: center;
      width: 35px;
      height: 35px;
      flex-shrink: 0;
      border-radius: 10px;
    }

    .overview-item__icon mat-icon {
      font-size: 18px;
    }

    .overview-item__icon--pending {
      background: #fff4df;
      color: #c48628;
    }

    .overview-item__icon--processing {
      background: #f0eafd;
      color: #8062bc;
    }

    .overview-item__icon--delivered {
      background: #e4f5eb;
      color: #26946b;
    }

    .overview-item__text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }

    .overview-item__text strong {
      color: var(--admin-text);
      font-size: 11px;
    }

    .overview-item__text span {
      color: var(--admin-muted);
      font-size: 9px;
    }

    .overview-item > a {
      color: var(--admin-muted);
      display: grid;
      place-items: center;
    }

    .overview-item > a:hover {
      color: var(--admin-accent);
    }

    .overview-button {
      width: 100%;
      margin-top: 18px;
      min-height: 39px;
      border-color: var(--admin-border) !important;
      color: var(--admin-accent) !important;
      font-size: 10px;
      font-weight: 700;
      border-radius: 8px !important;
    }

    /* Quick actions */

    .quick-actions {
      padding: 22px;
      border: 1px solid var(--admin-border);
      background: var(--admin-surface);
      border-radius: 14px;
    }

    .quick-actions > p {
      margin-bottom: 15px;
    }

    .quick-action {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 12px 0;
      border-top: 1px solid var(--admin-border);
      color: inherit;
      text-decoration: none;
      transition: opacity .15s ease;
    }

    .quick-action:hover {
      opacity: .75;
    }

    .quick-action__icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      flex-shrink: 0;
      border-radius: 10px;
    }

    .quick-action__icon--product {
      color: #087f70;
      background: #e3f3ee;
    }

    .quick-action__icon--catalogue {
      color: #3474bd;
      background: #e8f0fc;
    }

    .quick-action__icon--orders {
      color: #8062bc;
      background: #f0eafd;
    }

    .quick-action__text {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }

    .quick-action__text strong {
      color: var(--admin-text);
      font-size: 10px;
    }

    .quick-action__text span {
      color: var(--admin-muted);
      font-size: 9px;
    }

    .quick-action__arrow {
      color: var(--admin-muted);
      font-size: 16px;
    }

    /* States */

    .state-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 280px;
      padding: 30px;
      border-radius: 14px;
      border: 1px solid var(--admin-border);
      background: var(--admin-surface);
      text-align: center;
    }

    .state-card p {
      margin: 0;
      color: var(--admin-muted);
      font-size: 12px;
    }

    .state-card h3 {
      margin: 0;
      color: var(--admin-text);
      font-size: 16px;
    }

    .state-card--error {
      color: #c44c4c;
    }

    .state-icon {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 14px;
    }

    .state-icon--error {
      color: #c44c4c;
      background: #fceaea;
    }

    .retry-button {
      margin-top: 8px;
      background: var(--admin-accent) !important;
      color: #ffffff !important;
      border-radius: 8px !important;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 45px 15px;
      text-align: center;
    }

    .empty-state__icon {
      display: grid;
      place-items: center;
      width: 55px;
      height: 55px;
      border-radius: 16px;
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
    }

    .empty-state h3 {
      margin: 15px 0 5px;
      font-size: 13px;
      color: var(--admin-text);
    }

    .empty-state p {
      margin: 0;
      color: var(--admin-muted);
      font-size: 11px;
    }

    /* Tablet */

    @media (max-width: 1200px) {
      .stats-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .dashboard-grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .right-column {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: start;
      }
    }

    @media (max-width: 900px) {
      .welcome-section {
        align-items: flex-start;
        flex-direction: column;
      }

      .orders-list__header {
        display: none;
      }

      .order-row {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        padding: 16px 10px;
      }

      .order-cell {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .mobile-label {
        display: block;
        color: var(--admin-muted);
        font-size: 8px;
        font-weight: 800;
        letter-spacing: .7px;
      }
    }

    /* Mobile */

    @media (max-width: 600px) {
      .dashboard {
        gap: 23px;
      }

      .welcome-section {
        padding: 24px 20px;
        min-height: 0;
        border-radius: 14px;
      }

      .welcome-section h1 {
        font-size: 24px;
      }

      .welcome-section p {
        font-size: 11px;
      }

      .welcome-section__actions {
        width: 100%;
      }

      .welcome-section__actions a {
        flex: 1;
        justify-content: center;
        min-width: 0;
      }

      .welcome-decoration {
        right: -35px;
        bottom: -80px;
      }

      .stats-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .stat-card {
        padding: 14px;
      }

      .stat-card__top {
        margin-bottom: 17px;
      }

      .stat-caption {
        font-size: 7px;
      }

      .stat-card__value {
        font-size: 25px;
      }

      .stat-label {
        font-size: 10px;
      }

      .stat-description {
        font-size: 9px;
      }

      .right-column {
        grid-template-columns: minmax(0, 1fr);
      }

      .panel {
        padding: 17px 14px;
      }

      .panel-header h2,
      .section-heading h2,
      .quick-actions h2 {
        font-size: 15px;
      }

      .order-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 15px 10px;
        padding: 16px 4px;
      }

      .order-cell {
        font-size: 10px;
      }

      .order-cell--reference {
        grid-column: span 2;
      }

      .order-cell--reference a {
        font-size: 11px;
      }

      .status-pill {
        font-size: 8px;
        padding: 5px 7px;
      }
    }

    @media (max-width: 360px) {
      .stats-grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .stat-card {
        padding: 15px;
      }

      .stat-card__top {
        margin-bottom: 12px;
      }

      .welcome-section__actions {
        flex-direction: column;
      }
    }
  `],
})
export class AdminDashboardComponent {
  private readonly data = inject(AdminDataService);

  readonly today = new Date();

  loading = signal(true);
  error = signal<string | null>(null);
  stats = signal<DashboardStats | null>(null);
  recentOrders = signal<AdminOrderRow[]>([]);

  constructor() {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [stats, orders] = await Promise.all([
        this.data.getDashboardStats(),
        this.data.getRecentOrders(),
      ]);

      this.stats.set(stats);
      this.recentOrders.set(orders);
    } catch (e) {
      this.error.set(
        e instanceof Error
          ? e.message
          : 'Could not load the dashboard'
      );
    } finally {
      this.loading.set(false);
    }
  }

  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status] ?? status;
  }
}
