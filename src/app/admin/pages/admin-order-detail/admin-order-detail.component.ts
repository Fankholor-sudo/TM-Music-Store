import { Component, inject, signal } from "@angular/core";
import { DatePipe, DecimalPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { MatCardModule } from "@angular/material/card";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatChipsModule } from "@angular/material/chips";
import { MatDividerModule } from "@angular/material/divider";
import { MatSelectModule } from "@angular/material/select";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { FormsModule } from "@angular/forms";
import {
  AdminDataService,
  AdminOrderRow,
  OrderStatusHistoryRow,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from "../../services/admin-data.service";
import { AdminAuthService } from "../../services/admin-auth.service";

@Component({
  selector: "app-admin-order-detail",
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatDividerModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
  ],
  template: `
    <div class="detail-header">
      <a
        mat-icon-button
        routerLink="/mh-console/orders"
        aria-label="Back to orders"
        matTooltip="Back"
      >
        <mat-icon>arrow_back</mat-icon>
      </a>
      <div>
        <h1>Order {{ order()?.reference }}</h1>
        <p class="detail-header__date">
          {{ order()?.created_at | date: "d MMMM y, HH:mm" }}
        </p>
      </div>
    </div>

    @if (loading()) {
      <div class="state state--loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <div class="state state--error">
        <mat-icon>error_outline</mat-icon>
        <p>{{ error() }}</p>
        <button mat-stroked-button (click)="load()">Retry</button>
      </div>
    } @else if (order(); as o) {
      <div class="detail-grid">
        <div class="detail-main">
          <mat-card class="block">
            <h2><mat-icon>person</mat-icon> Customer</h2>
            <div class="kv-grid">
              <div class="kv">
                <span class="kv__label">Name</span
                ><span>{{ o.first_name }} {{ o.last_name }}</span>
              </div>
              <div class="kv">
                <span class="kv__label">Email</span><span>{{ o.email }}</span>
              </div>
              <div class="kv">
                <span class="kv__label">Phone</span><span>{{ o.phone }}</span>
              </div>
            </div>
          </mat-card>

          <mat-card class="block">
            <h2><mat-icon>local_shipping</mat-icon> Shipping</h2>
            <div class="ship-method">
              <mat-chip-option class="chip chip--status" [selected]="false">
                {{
                  o.shipping_method === "pep_store"
                    ? "PEP/PAXI collection"
                    : "Door delivery"
                }}
              </mat-chip-option>
            </div>

            @if (o.shipping_method === "pep_store") {
              <div class="kv-grid">
                <div class="kv">
                  <span class="kv__label">Selected store (free text)</span
                  ><span>{{ o.pep_store_location || "—" }}</span>
                </div>
              </div>
              @if (
                o.paxi_point_name || o.paxi_point_code || o.paxi_point_address
              ) {
                <div class="kv-grid">
                  <div class="kv">
                    <span class="kv__label">PAXI point</span
                    ><span>{{ o.paxi_point_name || "—" }}</span>
                  </div>
                  <div class="kv">
                    <span class="kv__label">Point code</span
                    ><span>{{ o.paxi_point_code || "—" }}</span>
                  </div>
                  <div class="kv">
                    <span class="kv__label">Province</span
                    ><span>{{ o.paxi_point_province || "—" }}</span>
                  </div>
                  <div class="kv kv--wide">
                    <span class="kv__label">Address</span
                    ><span>{{ o.paxi_point_address || "—" }}</span>
                  </div>
                </div>
              }
            } @else {
              <div class="kv-grid">
                <div class="kv kv--wide">
                  <span class="kv__label">Delivery address</span
                  ><span>{{ o.delivery_address || "—" }}</span>
                </div>
                <div class="kv">
                  <span class="kv__label">City</span
                  ><span>{{ o.delivery_city || "—" }}</span>
                </div>
                <div class="kv">
                  <span class="kv__label">Postal code</span
                  ><span>{{ o.delivery_postal_code || "—" }}</span>
                </div>
                @if (
                  o.delivery_latitude != null && o.delivery_longitude != null
                ) {
                  <div class="kv kv--wide">
                    <span class="kv__label">Coordinates</span>
                    <span>
                      {{ o.delivery_latitude }}, {{ o.delivery_longitude }}
                      <a
                        class="map-link"
                        [href]="
                          'https://www.google.com/maps?q=' +
                          o.delivery_latitude +
                          ',' +
                          o.delivery_longitude
                        "
                        target="_blank"
                        rel="noopener"
                        >Open in maps<mat-icon>open_in_new</mat-icon></a
                      >
                    </span>
                  </div>
                }
              </div>
            }
          </mat-card>

          <mat-card class="block">
            <h2><mat-icon>shopping_bag</mat-icon> Items</h2>
            @for (item of o.items_json; track item.product_id) {
              <div class="item-row">
                <img
                  [src]="item.product_image"
                  [alt]="item.product_name"
                  loading="lazy"
                />
                <div class="item-row__info">
                  <span class="item-row__name">{{ item.product_name }}</span>
                  <span class="item-row__meta"
                    >Qty {{ item.quantity }} × R
                    {{ item.unit_price | number: "1.2-2" }}</span
                  >
                </div>
                <span class="item-row__total"
                  >R {{ item.line_total | number: "1.2-2" }}</span
                >
              </div>
            }
            <mat-divider />
            <div class="totals">
              <div>
                <span>Subtotal</span
                ><span>R {{ o.subtotal | number: "1.2-2" }}</span>
              </div>
              <div>
                <span>Shipping</span
                ><span>R {{ o.shipping_cost | number: "1.2-2" }}</span>
              </div>
              <div class="totals__grand">
                <span>Total</span><span>R {{ o.total | number: "1.2-2" }}</span>
              </div>
            </div>
          </mat-card>

          <mat-card class="block">
            <h2><mat-icon>history</mat-icon> Status history</h2>
            @if (history().length === 0) {
              <p class="muted">No status changes recorded yet.</p>
            } @else {
              <ul class="hist-list">
                @for (h of history(); track h.id) {
                  <li class="hist-item">
                    <span class="hist-dot"></span>
                    <div class="hist-body">
                      <span class="hist-status">{{
                        statusLabel(h.status)
                      }}</span>
                      <span class="hist-meta"
                        >{{ h.created_at | date: "d MMM y, HH:mm" }} ·
                        {{ h.changed_by_email || "system" }}</span
                      >
                      @if (h.note) {
                        <span class="hist-note">{{ h.note }}</span>
                      }
                    </div>
                  </li>
                }
              </ul>
            }
          </mat-card>
        </div>

        <div class="detail-side">
          <mat-card class="block">
            <h2><mat-icon>payments</mat-icon> Payment</h2>
            <div class="kv-grid">
              <div class="kv">
                <span class="kv__label">Status</span>
                <mat-chip-option
                  class="chip"
                  [class.chip--paid]="o.payment_status === 'paid'"
                  [class.chip--failed]="o.payment_status === 'failed'"
                  [selected]="false"
                >
                  {{ o.payment_status }}
                </mat-chip-option>
              </div>
              <div class="kv kv--wide">
                <span class="kv__label">Paystack reference</span
                ><span class="mono">{{ o.paystack_reference || "—" }}</span>
              </div>
            </div>
            <p class="side-note">
              Payment status is managed by Paystack and is never changed by
              updating the order status.
            </p>
          </mat-card>

          <mat-card class="block">
            <h2><mat-icon>sync</mat-icon> Fulfilment status</h2>
            <mat-form-field
              appearance="outline"
              subscriptSizing="dynamic"
              class="status-select"
            >
              <mat-label>Order status</mat-label>
              <mat-select
                [value]="o.order_status"
                (selectionChange)="updateStatus($event.value)"
                [disabled]="savingStatus()"
                panelClass="admin-status-select-panel"
              >
                @for (s of statuses; track s) {
                  <mat-option [value]="s">{{ statusLabel(s) }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field
              appearance="outline"
              subscriptSizing="dynamic"
              class="status-note"
            >
              <mat-label>Note (optional)</mat-label>
              <input
                matInput
                [(ngModel)]="statusNote"
                maxlength="200"
                placeholder="e.g. Parcel dropped off at PEP"
              />
            </mat-form-field>
            @if (savingStatus()) {
              <div class="saving"><mat-spinner diameter="18" /> Saving…</div>
            }
            @if (statusSaved()) {
              <div class="saved">
                <mat-icon>check_circle</mat-icon> Status updated
              </div>
            }
          </mat-card>
        </div>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      color: var(--admin-text, #17252b);
    }

    /* Header */

    .detail-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
      color: var(--admin-text, #17252b);
    }

    .detail-header h1 {
      font-size: 1.3rem;
      font-weight: 600;
      margin: 0;
      color: var(--admin-text, #17252b);
    }

    .detail-header__date {
      margin: 2px 0 0;
      font-size: 0.82rem;
      color: var(--admin-muted, #718087);
    }

    /* Layout */

    .detail-grid {
      display: grid;
      grid-template-columns: 1.7fr 1fr;
      gap: 20px;
      align-items: start;
    }

    .detail-main,
    .detail-side {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }

    /* Cards */

    .block {
      padding: 20px;
      background: var(--admin-surface, #ffffff) !important;
      color: var(--admin-text, #17252b) !important;
      border: 1px solid var(--admin-border, #e7eceb);
      border-radius: 12px !important;
      box-shadow: none !important;
    }

    .block h2 {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1rem;
      font-weight: 600;
      margin: 0 0 14px;
      color: var(--admin-text, #17252b);
    }

    .block h2 mat-icon {
      color: var(--admin-accent, #087f70);
    }

    /* Key-value information */

    .kv-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 10px 20px;
    }

    .kv {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      color: var(--admin-text, #17252b);
    }

    .kv--wide {
      grid-column: 1 / -1;
    }

    .kv__label {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--admin-muted, #718087);
      font-weight: 600;
    }

    .kv span:last-child {
      overflow-wrap: anywhere;
    }

    /* Shipping */

    .ship-method {
      margin-bottom: 14px;
    }

    .map-link {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-left: 6px;
      color: var(--admin-accent, #087f70);
      font-size: 0.82rem;
      text-decoration: none;
    }

    .map-link:hover {
      text-decoration: underline;
    }

    .map-link mat-icon {
      width: 14px;
      height: 14px;
      font-size: 14px;
    }

    /* Order items */

    .item-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0;
      color: var(--admin-text, #17252b);
    }

    .item-row img {
      width: 48px;
      height: 48px;
      flex-shrink: 0;
      border-radius: 6px;
      object-fit: cover;
      background: var(--admin-surface-hover, #f1f6f5);
    }

    .item-row__info {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .item-row__name {
      font-weight: 500;
      color: var(--admin-text, #17252b);
      overflow-wrap: anywhere;
    }

    .item-row__meta {
      font-size: 0.8rem;
      color: var(--admin-muted, #718087);
    }

    .item-row__total {
      font-weight: 600;
      color: var(--admin-text, #17252b);
      white-space: nowrap;
    }

    /* Totals */

    .totals {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .totals > div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      color: var(--admin-muted, #718087);
    }

    .totals__grand {
      font-weight: 700;
      font-size: 1.05rem;
      color: var(--admin-text, #17252b) !important;
      padding-top: 6px;
    }

    /* Status chips */

    .chip {
      width: fit-content;
      border-radius: 12px;
      font-size: 0.75rem;
      background: var(--admin-surface-hover, #f1f6f5) !important;
      color: var(--admin-text, #17252b) !important;
    }

    .chip--paid {
      background: #e8f5e9 !important;
      color: #2e7d32 !important;
    }

    .chip--failed {
      background: #ffebee !important;
      color: #c62828 !important;
    }

    .chip--status {
      background: var(--admin-accent-soft, #e5f3ef) !important;
      color: var(--admin-accent, #087f70) !important;
    }

    /* Form fields */

    .status-select,
    .status-note {
      width: 100%;
      margin-bottom: 10px;
    }

    /*
      Angular Material MDC internals need deep styling because
      their internal elements are rendered by Material components.
    */

    :host ::ng-deep .block .mat-mdc-form-field {
      color: var(--admin-text, #17252b);
    }

    :host ::ng-deep .block .mat-mdc-text-field-wrapper {
      background: var(--admin-surface, #ffffff);
    }

    :host ::ng-deep .block .mat-mdc-form-field-input-control,
    :host ::ng-deep .block .mat-mdc-select-value,
    :host ::ng-deep .block .mat-mdc-select-arrow,
    :host ::ng-deep .block input.mat-mdc-input-element {
      color: var(--admin-text, #17252b) !important;
    }

    :host ::ng-deep .block .mat-mdc-form-field-infix {
      color: var(--admin-text, #17252b);
    }

    :host ::ng-deep .block .mdc-floating-label {
      color: var(--admin-muted, #718087);
    }

    :host ::ng-deep .block .mdc-notched-outline__leading,
    :host ::ng-deep .block .mdc-notched-outline__notch,
    :host ::ng-deep .block .mdc-notched-outline__trailing {
      border-color: var(--admin-border, #e7eceb) !important;
    }

    :host ::ng-deep .block .mat-mdc-form-field.mat-focused
      .mdc-notched-outline__leading,
    :host ::ng-deep .block .mat-mdc-form-field.mat-focused
      .mdc-notched-outline__notch,
    :host ::ng-deep .block .mat-mdc-form-field.mat-focused
      .mdc-notched-outline__trailing {
      border-color: var(--admin-accent, #087f70) !important;
    }

    :host ::ng-deep .block .mat-mdc-form-field .mat-mdc-form-field-icon-suffix,
    :host ::ng-deep .block .mat-mdc-form-field .mat-mdc-form-field-icon-prefix {
      color: var(--admin-muted, #718087);
    }

    /* Notes and messages */

    .side-note {
      font-size: 0.78rem;
      color: var(--admin-muted, #718087);
      margin: 10px 0 0;
      line-height: 1.5;
    }

    .saving,
    .saved {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      margin-top: 4px;
    }

    .saving {
      color: var(--admin-muted, #718087);
    }

    .saved {
      color: #2e9d62;
    }

    /* Status history */

    .hist-list {
      list-style: none;
      margin: 0;
      padding: 0;
      position: relative;
    }

    .hist-item {
      display: flex;
      gap: 12px;
      padding: 8px 0 8px 4px;
      position: relative;
    }

    .hist-item:not(:last-child)::before {
      content: '';
      position: absolute;
      left: 8px;
      top: 26px;
      bottom: -8px;
      width: 2px;
      background: var(--admin-border, #e7eceb);
    }

    .hist-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--admin-accent, #087f70);
      margin-top: 4px;
      flex-shrink: 0;
    }

    .hist-body {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .hist-status {
      font-weight: 600;
      color: var(--admin-text, #17252b);
    }

    .hist-meta {
      display: block;
      font-size: 0.78rem;
      color: var(--admin-muted, #718087);
      overflow-wrap: anywhere;
    }

    .hist-note {
      display: block;
      font-size: 0.85rem;
      color: var(--admin-muted, #718087);
      margin-top: 2px;
      overflow-wrap: anywhere;
    }

    .muted {
      color: var(--admin-muted, #718087);
      font-size: 0.88rem;
    }

    .mono {
      font-family: monospace;
      font-size: 0.85rem;
      overflow-wrap: anywhere;
    }

    /* Loading and error states */

    .state {
      padding: 32px;
      text-align: center;
      color: var(--admin-muted, #718087);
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

    /* Responsive */

    @media (max-width: 900px) {
      .detail-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 480px) {
      .block {
        padding: 16px;
      }

      .kv-grid {
        grid-template-columns: 1fr;
      }

      .item-row {
        gap: 9px;
      }

      .item-row img {
        width: 42px;
        height: 42px;
      }

      .item-row__total {
        font-size: 0.85rem;
      }
    }
  `],
})
export class AdminOrderDetailComponent {
  private route = inject(ActivatedRoute);
  private data = inject(AdminDataService);
  private auth = inject(AdminAuthService);

  readonly statuses = ORDER_STATUSES;

  loading = signal(true);
  error = signal<string | null>(null);
  order = signal<AdminOrderRow | null>(null);
  history = signal<OrderStatusHistoryRow[]>([]);
  savingStatus = signal(false);
  statusSaved = signal(false);
  statusNote = "";

  constructor() {
    this.load();
  }

  async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get("id");
    if (!id) {
      this.error.set("Order not found");
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const [order, history] = await Promise.all([
        this.data.getOrder(id),
        this.data.getStatusHistory(id),
      ]);
      if (!order) {
        this.error.set("Order not found");
      } else {
        this.order.set(order);
        this.history.set(history);
      }
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not load the order",
      );
    } finally {
      this.loading.set(false);
    }
  }

  async updateStatus(status: string): Promise<void> {
    const current = this.order();
    if (!current || this.savingStatus()) return;

    this.savingStatus.set(true);
    this.statusSaved.set(false);
    try {
      await this.data.updateOrderStatus(
        current.id,
        status,
        this.auth.user()?.email ?? "admin",
        this.statusNote,
      );
      this.order.set({ ...current, order_status: status });
      this.statusNote = "";
      this.statusSaved.set(true);
      await this.load();
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not update the status",
      );
    } finally {
      this.savingStatus.set(false);
    }
  }

  statusLabel(status: string): string {
    return ORDER_STATUS_LABELS[status] ?? status;
  }
}
