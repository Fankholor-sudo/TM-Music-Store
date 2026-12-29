import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import {
  AdminDataService,
  AdminOrderRow,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from '../../services/admin-data.service';

const PAGE_SIZE = 15;

@Component({
  selector: 'app-admin-order-list',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
  ],
  template: `
    <div class="orders-page">

      <!-- Page heading -->
      <header class="page-header">
        <div class="page-heading">
          <div class="eyebrow">
            <mat-icon>receipt_long</mat-icon>
            <span>STORE MANAGEMENT</span>
          </div>

          <h1>Orders</h1>
          <p class="page-description">
            Manage customer orders, track payments and monitor fulfilment.
          </p>
        </div>

        <div class="orders-count">
          <div class="count-icon">
            <mat-icon>shopping_bag</mat-icon>
          </div>
          <div class="count-copy">
            <span class="count-label">Total orders</span>
            <strong>{{ total() }}</strong>
          </div>
        </div>
      </header>

      <!-- Search and filters -->
      <section class="filter-panel">
        <div class="filter-heading">
          <div>
            <h2>All orders</h2>
            <p>Find and filter your store orders.</p>
          </div>

          <div class="results-count">
            <span class="results-dot"></span>
            {{ total() }} {{ total() === 1 ? 'order' : 'orders' }} found
          </div>
        </div>

        <div class="toolbar">
          <mat-form-field
            appearance="outline"
            subscriptSizing="dynamic"
            class="search-field"
          >
            <mat-label>Search orders</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              placeholder="Reference, customer name or email"
              [(ngModel)]="search"
              (keydown.enter)="onSearch()"
            />
          </mat-form-field>

          <mat-form-field
            appearance="outline"
            subscriptSizing="dynamic"
            class="status-field"
          >
            <mat-label>Order status</mat-label>
            <mat-select
              [(ngModel)]="statusFilter"
              (selectionChange)="onSearch()"
              panelClass="admin-status-select-panel"
            >
              <mat-option value="all">All statuses</mat-option>
              @for (s of statuses; track s) {
                <mat-option [value]="s">{{ statusLabel(s) }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <button
            mat-flat-button
            class="search-button"
            (click)="onSearch()"
          >
            <mat-icon>search</mat-icon>
            Search
          </button>
        </div>
      </section>

      <!-- Loading -->
      @if (loading()) {
        <div class="state-panel">
          <mat-spinner diameter="38" />
          <h3>Loading orders</h3>
          <p>Please wait while we retrieve your orders.</p>
        </div>
      }

      <!-- Error -->
      @else if (error()) {
        <div class="state-panel state-panel--error">
          <div class="state-icon state-icon--error">
            <mat-icon>error_outline</mat-icon>
          </div>
          <h3>Unable to load orders</h3>
          <p>{{ error() }}</p>
          <button mat-stroked-button class="retry-button" (click)="load()">
            <mat-icon>refresh</mat-icon>
            Try again
          </button>
        </div>
      }

      <!-- Empty state -->
      @else if (rows().length === 0) {
        <div class="state-panel">
          <div class="state-icon">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <h3>No orders found</h3>
          <p>
            @if (search || statusFilter !== 'all') {
              No orders match your current search or filters.
            } @else {
              Your customer orders will appear here once they come in.
            }
          </p>
        </div>
      }

      <!-- Orders table -->
      @else {
        <mat-card class="table-card">
          <div class="table-card-heading">
            <div>
              <h2>Order overview</h2>
              <p>A detailed view of your recent customer orders.</p>
            </div>
            <div class="table-heading-icon">
              <mat-icon>table_rows</mat-icon>
            </div>
          </div>

          <div class="table-scroll">
            <table mat-table [dataSource]="rows()" class="orders-table">

              <!-- Reference -->
              <ng-container matColumnDef="reference">
                <th mat-header-cell *matHeaderCellDef>Order</th>
                <td mat-cell *matCellDef="let o">
                  <div class="reference-cell">
                    <span class="reference-icon">
                      <mat-icon>receipt</mat-icon>
                    </span>
                    <div class="reference-copy">
                      <a
                        class="order-link"
                        [routerLink]="['/mh-console/orders', o.id]"
                      >
                        {{ o.reference }}
                      </a>
                      <span class="cell-caption">Order reference</span>
                    </div>
                  </div>
                </td>
              </ng-container>

              <!-- Customer -->
              <ng-container matColumnDef="customer">
                <th mat-header-cell *matHeaderCellDef>Customer</th>
                <td mat-cell *matCellDef="let o">
                  <div class="customer-cell">
                    <div class="customer-avatar">
                      {{ customerInitials(o) }}
                    </div>
                    <div class="customer-copy">
                      <span class="customer-name">
                        {{ o.first_name }} {{ o.last_name }}
                      </span>
                      <span class="customer-email">{{ o.email }}</span>
                    </div>
                  </div>
                </td>
              </ng-container>

              <!-- Shipping -->
              <ng-container matColumnDef="shipping">
                <th mat-header-cell *matHeaderCellDef>Delivery method</th>
                <td mat-cell *matCellDef="let o">
                  <div class="shipping-cell">
                    <span class="shipping-icon">
                      <mat-icon>
                        {{ o.shipping_method === 'pep_store' ? 'storefront' : 'local_shipping' }}
                      </mat-icon>
                    </span>
                    <span class="shipping-label">
                      {{ o.shipping_method === 'pep_store' ? 'PEP / PAXI collection' : 'Door delivery' }}
                    </span>
                  </div>
                </td>
              </ng-container>

              <!-- Total -->
              <ng-container matColumnDef="total">
                <th mat-header-cell *matHeaderCellDef>Total</th>
                <td mat-cell *matCellDef="let o">
                  <span class="order-total">
                    R {{ o.total | number: '1.2-2' }}
                  </span>
                </td>
              </ng-container>

              <!-- Payment -->
              <ng-container matColumnDef="payment">
                <th mat-header-cell *matHeaderCellDef>Payment</th>
                <td mat-cell *matCellDef="let o">
                  <span
                    class="status-badge"
                    [class.status-badge--paid]="o.payment_status === 'paid'"
                    [class.status-badge--failed]="o.payment_status === 'failed'"
                    [class.status-badge--pending]="o.payment_status === 'pending'"
                  >
                    <span class="badge-dot"></span>
                    {{ o.payment_status }}
                  </span>
                </td>
              </ng-container>

              <!-- Order status -->
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Fulfilment</th>
                <td mat-cell *matCellDef="let o">
                  <span
                    class="status-badge status-badge--fulfilment"
                    [class.status-badge--complete]="o.order_status === 'delivered' || o.order_status === 'completed'"
                    [class.status-badge--cancelled]="o.order_status === 'cancelled'"
                    [class.status-badge--processing]="o.order_status === 'processing'"
                    [class.status-badge--pending]="o.order_status === 'pending'"
                  >
                    <span class="badge-dot"></span>
                    {{ statusLabel(o.order_status) }}
                  </span>
                </td>
              </ng-container>

              <!-- Date -->
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Order date</th>
                <td mat-cell *matCellDef="let o">
                  <div class="date-cell">
                    <span>{{ o.created_at | date: 'd MMM y' }}</span>
                    <span class="cell-caption">
                      {{ o.created_at | date: 'HH:mm' }}
                    </span>
                  </div>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>

              <tr
                mat-row
                *matRowDef="let row; columns: displayedColumns"
                class="clickable-row"
                [routerLink]="['/mh-console/orders', row.id]"
              ></tr>
            </table>
          </div>

          <!-- Pagination -->
          <div class="pagination-container">
            <mat-paginator
              [length]="total()"
              [pageSize]="pageSize"
              [pageIndex]="page()"
              [pageSizeOptions]="[15, 30, 50]"
              (page)="onPage($event)"
              showFirstLastButtons
            />
          </div>
        </mat-card>
      }

      <!-- Footer note -->
      @if (!loading() && !error() && rows().length > 0) {
        <div class="page-footer">
          <mat-icon>info_outline</mat-icon>
          <span>Select an order to view its details and update its fulfilment status.</span>
        </div>
      }

    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        color: var(--admin-text);
      }

      .orders-page {
        width: 100%;
        min-width: 0;
      }

      /* Page heading */

      .page-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        margin-bottom: 28px;
      }

      .eyebrow {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--admin-accent);
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 1.5px;
        margin-bottom: 9px;
      }

      .eyebrow mat-icon {
        width: 17px;
        height: 17px;
        font-size: 17px;
      }

      .page-heading h1 {
        margin: 0;
        font-size: clamp(1.8rem, 3vw, 2.25rem);
        font-weight: 750;
        letter-spacing: -1.1px;
        line-height: 1.2;
        color: var(--admin-text);
      }

      .page-description {
        margin: 8px 0 0;
        color: var(--admin-muted);
        font-size: 0.9rem;
        line-height: 1.5;
      }

      .orders-count {
        display: flex;
        align-items: center;
        gap: 13px;
        padding: 14px 20px;
        min-width: 155px;
        background: var(--admin-surface);
        border: 1px solid var(--admin-border);
        border-radius: 14px;
      }

      .count-icon {
        display: grid;
        place-items: center;
        width: 42px;
        height: 42px;
        flex-shrink: 0;
        border-radius: 12px;
        color: var(--admin-accent);
        background: var(--admin-accent-soft);
      }

      .count-icon mat-icon {
        font-size: 21px;
        width: 21px;
        height: 21px;
      }

      .count-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .count-label {
        color: var(--admin-muted);
        font-size: 0.72rem;
        font-weight: 600;
      }

      .count-copy strong {
        color: var(--admin-text);
        font-size: 1.3rem;
        line-height: 1.2;
        font-weight: 750;
      }

      /* Filter panel */

      .filter-panel {
        padding: 21px 23px 19px;
        margin-bottom: 22px;
        background: var(--admin-surface);
        border: 1px solid var(--admin-border);
        border-radius: 15px;
      }

      .filter-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 17px;
      }

      .filter-heading h2,
      .table-card-heading h2 {
        margin: 0;
        color: var(--admin-text);
        font-size: 1rem;
        font-weight: 700;
      }

      .filter-heading p,
      .table-card-heading p {
        margin: 4px 0 0;
        color: var(--admin-muted);
        font-size: 0.8rem;
      }

      .results-count {
        display: flex;
        align-items: center;
        gap: 7px;
        color: var(--admin-muted);
        font-size: 0.77rem;
        font-weight: 600;
        white-space: nowrap;
      }

      .results-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--admin-accent);
      }

      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .search-field {
        flex: 1;
        min-width: 220px;
      }

      .status-field {
        width: 210px;
        flex-shrink: 0;
      }

      .search-field,
      .status-field {
        border-radius: 9px;
      }

      :host ::ng-deep .filter-panel .mat-mdc-text-field-wrapper {
        background: var(--admin-bg);
        border-radius: 9px;
      }

      :host ::ng-deep .filter-panel .mat-mdc-form-field-infix {
        min-height: 48px;
      }

      :host ::ng-deep .filter-panel .mat-mdc-form-field-icon-prefix {
        color: var(--admin-muted);
        padding-right: 8px;
      }

      :host ::ng-deep .filter-panel .mat-mdc-form-field-icon-prefix mat-icon {
        font-size: 20px;
      }

      :host ::ng-deep .filter-panel .mdc-floating-label,
      :host ::ng-deep .filter-panel input,
      :host ::ng-deep .filter-panel .mat-mdc-select-value,
      :host ::ng-deep .filter-panel .mat-mdc-select-arrow {
        color: var(--admin-text) !important;
      }

      :host ::ng-deep .filter-panel .mdc-notched-outline__leading,
      :host ::ng-deep .filter-panel .mdc-notched-outline__notch,
      :host ::ng-deep .filter-panel .mdc-notched-outline__trailing {
        border-color: var(--admin-border) !important;
      }

      .search-button {
        height: 48px;
        padding: 0 23px;
        border-radius: 9px;
        background: var(--admin-accent) !important;
        color: #fff !important;
        font-size: 0.85rem;
        font-weight: 650;
        box-shadow: none !important;
        flex-shrink: 0;
      }

      .search-button mat-icon {
        margin-right: 5px;
        font-size: 19px;
      }

      .search-button:hover {
        filter: brightness(1.08);
      }

      /* Table card */

      .table-card {
        padding: 0;
        overflow: hidden;
        background: var(--admin-surface);
        border: 1px solid var(--admin-border);
        border-radius: 15px;
        box-shadow: none;
      }

      .table-card-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 21px 23px;
        border-bottom: 1px solid var(--admin-border);
      }

      .table-heading-icon {
        display: grid;
        place-items: center;
        width: 37px;
        height: 37px;
        border-radius: 10px;
        background: var(--admin-accent-soft);
        color: var(--admin-accent);
      }

      .table-heading-icon mat-icon {
        font-size: 19px;
      }

      .table-scroll {
        width: 100%;
        overflow-x: auto;
      }

      .orders-table {
        width: 100%;
        min-width: 1000px;
        background: transparent;
      }

      :host ::ng-deep .orders-table .mat-mdc-header-row {
        height: 48px;
        background: var(--admin-bg);
      }

      :host ::ng-deep .orders-table .mat-mdc-header-cell {
        color: var(--admin-muted);
        font-size: 0.69rem;
        font-weight: 750;
        letter-spacing: 0.55px;
        text-transform: uppercase;
        border-bottom: 1px solid var(--admin-border);
        white-space: nowrap;
      }

      :host ::ng-deep .orders-table .mat-mdc-cell {
        height: 76px;
        color: var(--admin-text);
        font-size: 0.82rem;
        border-bottom: 1px solid var(--admin-border);
      }

      :host ::ng-deep .orders-table .mat-mdc-row:last-child .mat-mdc-cell {
        border-bottom: 0;
      }

      .clickable-row {
        cursor: pointer;
        transition: background 150ms ease;
      }

      :host ::ng-deep .orders-table .clickable-row:hover {
        background: var(--admin-surface-hover);
      }

      /* Reference */

      .reference-cell {
        display: flex;
        align-items: center;
        gap: 11px;
      }

      .reference-icon {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        flex-shrink: 0;
        border-radius: 10px;
        color: var(--admin-accent);
        background: var(--admin-accent-soft);
      }

      .reference-icon mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }

      .reference-copy,
      .customer-copy,
      .date-cell {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .order-link {
        color: var(--admin-accent);
        font-weight: 750;
        font-size: 0.82rem;
        text-decoration: none;
      }

      .order-link:hover {
        text-decoration: underline;
      }

      .cell-caption {
        color: var(--admin-muted);
        font-size: 0.7rem;
      }

      /* Customer */

      .customer-cell {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 190px;
      }

      .customer-avatar {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        flex-shrink: 0;
        border-radius: 50%;
        background: var(--admin-accent-soft);
        color: var(--admin-accent);
        font-size: 0.72rem;
        font-weight: 800;
      }

      .customer-name {
        color: var(--admin-text);
        font-size: 0.81rem;
        font-weight: 650;
        white-space: nowrap;
      }

      .customer-email {
        color: var(--admin-muted);
        font-size: 0.72rem;
        white-space: nowrap;
      }

      /* Shipping */

      .shipping-cell {
        display: flex;
        align-items: center;
        gap: 8px;
        white-space: nowrap;
      }

      .shipping-icon {
        display: grid;
        place-items: center;
        width: 29px;
        height: 29px;
        border-radius: 8px;
        color: var(--admin-muted);
        background: var(--admin-bg);
      }

      .shipping-icon mat-icon {
        font-size: 17px;
        width: 17px;
        height: 17px;
      }

      .shipping-label {
        font-size: 0.77rem;
        color: var(--admin-text);
      }

      /* Total */

      .order-total {
        font-weight: 750;
        font-size: 0.85rem;
        white-space: nowrap;
        color: var(--admin-text);
      }

      /* Status badges */

      .status-badge {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 10px;
        border-radius: 30px;
        background: var(--admin-bg);
        color: var(--admin-muted);
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: capitalize;
        white-space: nowrap;
      }

      .badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      .status-badge--paid,
      .status-badge--complete {
        background: rgba(22, 163, 74, 0.11);
        color: #16a34a;
      }

      .status-badge--failed,
      .status-badge--cancelled {
        background: rgba(220, 38, 38, 0.11);
        color: #dc2626;
      }

      .status-badge--pending {
        background: rgba(217, 119, 6, 0.11);
        color: #d97706;
      }

      .status-badge--processing {
        background: rgba(37, 99, 235, 0.11);
        color: #3b82f6;
      }

      .status-badge--fulfilment {
        text-transform: none;
      }

      /* Date */

      .date-cell > span:first-child {
        color: var(--admin-text);
        font-size: 0.79rem;
        font-weight: 600;
        white-space: nowrap;
      }

      /* Pagination */

      .pagination-container {
        padding: 3px 12px;
        border-top: 1px solid var(--admin-border);
        background: var(--admin-surface);
      }

      :host ::ng-deep .pagination-container .mat-mdc-paginator {
        background: transparent;
        color: var(--admin-muted);
      }

      :host ::ng-deep .pagination-container .mat-mdc-paginator-container {
        min-height: 58px;
      }

      :host ::ng-deep .pagination-container .mat-mdc-paginator-page-size-label,
      :host ::ng-deep .pagination-container .mat-mdc-paginator-range-label {
        color: var(--admin-muted);
        font-size: 0.75rem;
      }

      :host ::ng-deep .pagination-container .mat-mdc-icon-button {
        color: var(--admin-text);
      }

      /* Loading / error / empty states */

      .state-panel {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 280px;
        padding: 36px 20px;
        text-align: center;
        background: var(--admin-surface);
        border: 1px solid var(--admin-border);
        border-radius: 15px;
      }

      .state-panel mat-spinner {
        margin-bottom: 17px;
      }

      :host ::ng-deep .state-panel .mdc-circular-progress__determinate-circle,
      :host ::ng-deep .state-panel .mdc-circular-progress__indeterminate-circle-graphic {
        stroke: var(--admin-accent) !important;
      }

      .state-panel h3 {
        margin: 16px 0 5px;
        color: var(--admin-text);
        font-size: 1rem;
        font-weight: 700;
      }

      .state-panel p {
        max-width: 400px;
        margin: 0;
        color: var(--admin-muted);
        font-size: 0.83rem;
        line-height: 1.6;
      }

      .state-icon {
        display: grid;
        place-items: center;
        width: 58px;
        height: 58px;
        border-radius: 17px;
        background: var(--admin-accent-soft);
        color: var(--admin-accent);
      }

      .state-icon mat-icon {
        width: 28px;
        height: 28px;
        font-size: 28px;
      }

      .state-icon--error {
        color: #dc2626;
        background: rgba(220, 38, 38, 0.1);
      }

      .retry-button {
        margin-top: 19px;
        color: var(--admin-accent) !important;
        border-color: var(--admin-border) !important;
      }

      /* Footer */

      .page-footer {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 16px;
        color: var(--admin-muted);
        font-size: 0.75rem;
      }

      .page-footer mat-icon {
        width: 17px;
        height: 17px;
        font-size: 17px;
        color: var(--admin-accent);
      }

      /* Responsive */

      @media (max-width: 900px) {
        .toolbar {
          flex-wrap: wrap;
        }

        .search-field {
          flex-basis: 100%;
          max-width: none;
        }

        .status-field {
          flex: 1;
          width: auto;
        }
      }

      @media (max-width: 600px) {
        .page-header {
          align-items: flex-start;
          margin-bottom: 21px;
        }

        .orders-count {
          min-width: auto;
          padding: 10px;
        }

        .count-icon {
          width: 36px;
          height: 36px;
        }

        .count-label {
          display: none;
        }

        .count-copy strong {
          font-size: 1.05rem;
        }

        .page-description {
          max-width: 270px;
          font-size: 0.82rem;
        }

        .filter-panel {
          padding: 17px 15px;
          margin-bottom: 17px;
        }

        .filter-heading {
          align-items: flex-start;
          flex-direction: column;
          gap: 9px;
        }

        .toolbar {
          align-items: stretch;
          flex-direction: column;
          gap: 10px;
        }

        .search-field,
        .status-field {
          width: 100%;
          max-width: none;
          flex: none;
        }

        .search-button {
          width: 100%;
        }

        .table-card-heading {
          padding: 17px 15px;
        }

        .pagination-container {
          padding: 0;
        }

        :host ::ng-deep .pagination-container .mat-mdc-paginator-container {
          justify-content: center;
          padding: 5px;
        }

        :host ::ng-deep .pagination-container .mat-mdc-paginator-page-size {
          margin-right: 5px;
        }

        :host ::ng-deep .pagination-container .mat-mdc-paginator-range-label {
          margin: 0 5px;
        }

        .page-footer {
          align-items: flex-start;
          line-height: 1.5;
        }
      }
    `,
  ],
})
export class AdminOrderListComponent {
  private data = inject(AdminDataService);

  readonly pageSize = PAGE_SIZE;
  readonly statuses = ORDER_STATUSES;

  loading = signal(true);
  error = signal<string | null>(null);
  rows = signal<AdminOrderRow[]>([]);
  total = signal(0);
  page = signal(0);

  search = '';
  statusFilter = 'all';

  displayedColumns = [
    'reference',
    'customer',
    'shipping',
    'total',
    'payment',
    'status',
    'date',
  ];

  constructor() {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const result = await this.data.getOrders({
        status: this.statusFilter,
        search: this.search,
        page: this.page(),
        pageSize: PAGE_SIZE,
      });

      this.rows.set(result.rows);
      this.total.set(result.total);
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : 'Could not load orders',
      );
    } finally {
      this.loading.set(false);
    }
  }

  onSearch(): void {
    this.page.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.load();
  }

  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status] ?? status;
  }

  customerInitials(order: AdminOrderRow): string {
    const first = order.first_name?.trim().charAt(0) ?? '';
    const last = order.last_name?.trim().charAt(0) ?? '';

    return (first + last).toUpperCase() || 'C';
  }
}