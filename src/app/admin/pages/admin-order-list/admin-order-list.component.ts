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
import { MatChipsModule } from '@angular/material/chips';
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
    MatChipsModule,
    MatPaginatorModule,
  ],
  template: `
    <h1 class="page-title">Orders</h1>

    <div class="toolbar">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search-field">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput placeholder="Search reference, email or name" [(ngModel)]="search" (keydown.enter)="onSearch()" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="status-field">
        <mat-label>Status</mat-label>
        <mat-select [(ngModel)]="statusFilter" (selectionChange)="onSearch()">
          <mat-option value="all">All</mat-option>
          @for (s of statuses; track s) {
            <mat-option [value]="s">{{ statusLabel(s) }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <button mat-stroked-button (click)="onSearch()">Search</button>
    </div>

    @if (loading()) {
      <div class="state state--loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <div class="state state--error">
        <mat-icon>error_outline</mat-icon>
        <p>{{ error() }}</p>
        <button mat-stroked-button (click)="load()">Retry</button>
      </div>
    } @else if (rows().length === 0) {
      <mat-card class="table-card">
        <div class="state">No orders found.</div>
      </mat-card>
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="rows()">
            <ng-container matColumnDef="reference">
              <th mat-header-cell *matHeaderCellDef>Reference</th>
              <td mat-cell *matCellDef="let o">
                <a class="order-link" [routerLink]="['/mh-console/orders', o.id]">{{ o.reference }}</a>
              </td>
            </ng-container>
            <ng-container matColumnDef="customer">
              <th mat-header-cell *matHeaderCellDef>Customer</th>
              <td mat-cell *matCellDef="let o">
                <div class="name-cell">
                  <span>{{ o.first_name }} {{ o.last_name }}</span>
                  <span class="sub">{{ o.email }}</span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="shipping">
              <th mat-header-cell *matHeaderCellDef>Shipping</th>
              <td mat-cell *matCellDef="let o">
                <mat-chip-option class="chip" [class.chip--status]="o.shipping_method === 'door_delivery'" [selected]="false">
                  {{ o.shipping_method === 'pep_store' ? 'PEP/PAXI collection' : 'Door delivery' }}
                </mat-chip-option>
              </td>
            </ng-container>
            <ng-container matColumnDef="total">
              <th mat-header-cell *matHeaderCellDef>Total</th>
              <td mat-cell *matCellDef="let o">R {{ o.total | number: '1.2-2' }}</td>
            </ng-container>
            <ng-container matColumnDef="payment">
              <th mat-header-cell *matHeaderCellDef>Payment</th>
              <td mat-cell *matCellDef="let o">
                <mat-chip-option class="chip" [class.chip--paid]="o.payment_status === 'paid'" [class.chip--failed]="o.payment_status === 'failed'" [selected]="false">
                  {{ o.payment_status }}
                </mat-chip-option>
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let o">
                <mat-chip-option class="chip chip--status" [selected]="false">{{ statusLabel(o.order_status) }}</mat-chip-option>
              </td>
            </ng-container>
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Date</th>
              <td mat-cell *matCellDef="let o">{{ o.created_at | date: 'd MMM y, HH:mm' }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns" class="clickable-row" [routerLink]="['/mh-console/orders', row.id]"></tr>
          </table>
        </div>
        <mat-paginator
          [length]="total()"
          [pageSize]="pageSize"
          [pageIndex]="page()"
          [pageSizeOptions]="[15, 30, 50]"
          (page)="onPage($event)"
          showFirstLastButtons
        />
      </mat-card>
    }
  `,
  styles: [
    `
      .page-title {
        font-size: 1.4rem;
        font-weight: 600;
        margin: 0 0 16px;
      }
      .toolbar {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
        flex-wrap: wrap;
      }
      .search-field {
        flex: 1;
        min-width: 220px;
        max-width: 360px;
        background: #fff;
        border-radius: 6px;
      }
      .status-field {
        width: 190px;
        background: #fff;
        border-radius: 6px;
      }
      .table-card {
        padding: 0;
        overflow: hidden;
      }
      .table-scroll {
        overflow-x: auto;
      }
      table {
        width: 100%;
        min-width: 900px;
      }
      .clickable-row {
        cursor: pointer;
      }
      .order-link {
        color: #00796b;
        font-weight: 600;
        text-decoration: none;
      }
      .name-cell {
        display: flex;
        flex-direction: column;
      }
      .sub {
        font-size: 0.78rem;
        color: #5a6572;
      }
      .chip {
        border-radius: 12px;
        font-size: 0.75rem;
        background: #eceff1;
        color: #455a64;
      }
      .chip--paid {
        background: #e8f5e9;
        color: #2e7d32;
      }
      .chip--failed {
        background: #ffebee;
        color: #c62828;
      }
      .chip--status {
        background: #e3f2fd;
        color: #1565c0;
      }
      .state {
        padding: 32px;
        text-align: center;
        color: #5a6572;
      }
      .state--loading,
      .state--error {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .state--error {
        color: #c62828;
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

  displayedColumns = ['reference', 'customer', 'shipping', 'total', 'payment', 'status', 'date'];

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
      this.error.set(e instanceof Error ? e.message : 'Could not load orders');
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
}
