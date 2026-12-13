import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { AdminDataService, DashboardStats, AdminOrderRow, ORDER_STATUS_LABELS } from '../../services/admin-data.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatChipsModule,
  ],
  template: `
    <h1 class="page-title">Dashboard</h1>

    @if (loading()) {
      <div class="state state--loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <div class="state state--error">
        <mat-icon>error_outline</mat-icon>
        <p>{{ error() }}</p>
        <button mat-stroked-button (click)="load()">Retry</button>
      </div>
    } @else {
      <div class="stats-grid">
        <mat-card class="stat-card">
          <mat-icon class="stat-card__icon stat-card__icon--products">inventory_2</mat-icon>
          <div>
            <div class="stat-card__value">{{ stats()!.totalProducts }}</div>
            <div class="stat-card__label">Total products</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <mat-icon class="stat-card__icon stat-card__icon--orders">receipt_long</mat-icon>
          <div>
            <div class="stat-card__value">{{ stats()!.totalOrders }}</div>
            <div class="stat-card__label">Total orders</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <mat-icon class="stat-card__icon stat-card__icon--pending">schedule</mat-icon>
          <div>
            <div class="stat-card__value">{{ stats()!.pendingOrders }}</div>
            <div class="stat-card__label">Pending orders</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <mat-icon class="stat-card__icon stat-card__icon--processing">sync</mat-icon>
          <div>
            <div class="stat-card__value">{{ stats()!.processingOrders }}</div>
            <div class="stat-card__label">Processing orders</div>
          </div>
        </mat-card>
        <mat-card class="stat-card">
          <mat-icon class="stat-card__icon stat-card__icon--delivered">check_circle</mat-icon>
          <div>
            <div class="stat-card__value">{{ stats()!.deliveredOrders }}</div>
            <div class="stat-card__label">Delivered orders</div>
          </div>
        </mat-card>
      </div>

      <div class="recent-header">
        <h2>Recent orders</h2>
        <a mat-button routerLink="/mh-console/orders">View all<mat-icon>arrow_forward</mat-icon></a>
      </div>

      <mat-card class="table-card">
        @if (recentOrders().length === 0) {
          <div class="state">No orders yet.</div>
        } @else {
          <div class="table-scroll">
            <table mat-table [dataSource]="recentOrders()">
              <ng-container matColumnDef="reference">
                <th mat-header-cell *matHeaderCellDef>Reference</th>
                <td mat-cell *matCellDef="let o">
                  <a class="order-link" [routerLink]="['/mh-console/orders', o.id]">{{ o.reference }}</a>
                </td>
              </ng-container>
              <ng-container matColumnDef="customer">
                <th mat-header-cell *matHeaderCellDef>Customer</th>
                <td mat-cell *matCellDef="let o">{{ o.first_name }} {{ o.last_name }}</td>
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
                  <mat-chip-option class="chip chip--status" [selected]="false">
                    {{ statusLabel(o.order_status) }}
                  </mat-chip-option>
                </td>
              </ng-container>
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let o">{{ o.created_at | date: 'd MMM y, HH:mm' }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns" class="clickable-row"></tr>
            </table>
          </div>
        }
      </mat-card>
    }
  `,
  styles: [
    `
      .page-title {
        font-size: 1.4rem;
        font-weight: 600;
        margin: 0 0 20px;
      }
      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 16px;
        margin-bottom: 28px;
      }
      .stat-card {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px;
      }
      .stat-card__icon {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 22px;
      }
      .stat-card__icon--products { background: #00796b; }
      .stat-card__icon--orders { background: #1565c0; }
      .stat-card__icon--pending { background: #ef6c00; }
      .stat-card__icon--processing { background: #6a1b9a; }
      .stat-card__icon--delivered { background: #2e7d32; }
      .stat-card__value {
        font-size: 1.6rem;
        font-weight: 700;
        line-height: 1.1;
      }
      .stat-card__label {
        font-size: 0.8rem;
        color: #5a6572;
      }
      .recent-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      .recent-header h2 {
        font-size: 1.05rem;
        font-weight: 600;
        margin: 0;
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
        min-width: 720px;
      }
      .clickable-row {
        cursor: pointer;
      }
      .order-link {
        color: #00796b;
        font-weight: 600;
        text-decoration: none;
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
export class AdminDashboardComponent {
  private data = inject(AdminDataService);

  loading = signal(true);
  error = signal<string | null>(null);
  stats = signal<DashboardStats | null>(null);
  recentOrders = signal<AdminOrderRow[]>([]);

  displayedColumns = ['reference', 'customer', 'total', 'payment', 'status', 'date'];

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
      this.error.set(e instanceof Error ? e.message : 'Could not load the dashboard');
    } finally {
      this.loading.set(false);
    }
  }

  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status] ?? status;
  }
}
