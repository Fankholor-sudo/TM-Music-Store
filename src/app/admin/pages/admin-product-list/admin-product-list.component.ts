import { Component, inject, signal, computed } from '@angular/core';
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
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ProductService } from '@/app/services/product.service';
import { Product } from '@/app/models/product.model';
import { AdminDataService } from '../../services/admin-data.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog.component';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-admin-product-list',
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
    MatChipsModule,
    MatMenuModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatDialogModule,
  ],
  template: `
    <div class="products-page">
      <header class="products-heading">
        <div class="heading-copy">
          <div class="eyebrow">
            <span class="eyebrow-dot"></span>
            STORE MANAGEMENT
          </div>
          <h1>Product catalogue</h1>
          <p>Manage your products, pricing and store visibility.</p>
        </div>

        <a
          mat-flat-button
          class="add-btn"
          routerLink="/mh-console/products/new"
        >
          <mat-icon>add</mat-icon>
          Add new product
        </a>
      </header>

      <section class="catalogue-overview">
        <div class="overview-icon">
          <mat-icon>inventory_2</mat-icon>
        </div>
        <div class="overview-copy">
          <span class="overview-label">TOTAL CATALOGUE</span>
          <strong>{{ total() }}</strong>
          <span class="overview-caption">Products in your store</span>
        </div>
        <div class="overview-decoration">
          <mat-icon>shopping_bag</mat-icon>
        </div>
      </section>

      <section class="catalogue-section">
        <div class="section-heading">
          <div>
            <span class="section-eyebrow">YOUR INVENTORY</span>
            <h2>All products</h2>
            <p>Search and manage your product listings.</p>
          </div>
          <span class="result-count">
            {{ total() }} products
          </span>
        </div>

        <div class="catalogue-toolbar">
          <mat-form-field
            appearance="outline"
            subscriptSizing="dynamic"
            class="search-field"
          >
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              placeholder="Search by product name or brand..."
              [(ngModel)]="search"
              (keydown.enter)="onSearch()"
            />
            @if (search) {
              <button
                mat-icon-button
                matSuffix
                type="button"
                aria-label="Clear search"
                (click)="search = ''; onSearch()"
              >
                <mat-icon>close</mat-icon>
              </button>
            }
          </mat-form-field>

          <button
            mat-stroked-button
            class="search-btn"
            (click)="onSearch()"
          >
            <mat-icon>search</mat-icon>
            Search
          </button>
        </div>

        @if (loading()) {
          <div class="state state--loading">
            <mat-spinner diameter="38"></mat-spinner>
            <p>Loading your products...</p>
          </div>
        } @else if (error()) {
          <div class="state state--error">
            <div class="state-icon">
              <mat-icon>error_outline</mat-icon>
            </div>
            <h3>Something went wrong</h3>
            <p>{{ error() }}</p>
            <button mat-stroked-button (click)="load()">Try again</button>
          </div>
        } @else if (rows().length === 0) {
          <div class="empty-state">
            <div class="empty-state__icon">
              <mat-icon>inventory_2</mat-icon>
            </div>
            <h3>No products found</h3>
            <p>
              @if (search) {
                Try a different search term.
              } @else {
                Your catalogue is waiting for its first product.
              }
            </p>
            @if (!search) {
              <a
                mat-flat-button
                class="add-btn"
                routerLink="/mh-console/products/new"
              >
                <mat-icon>add</mat-icon>
                Add your first product
              </a>
            }
          </div>
        } @else {
          <!-- Desktop catalogue table -->
          <div class="desktop-catalogue">
            <div class="table-scroll">
              <table mat-table [dataSource]="rows()">
                <ng-container matColumnDef="image">
                  <th mat-header-cell *matHeaderCellDef>IMAGE</th>
                  <td mat-cell *matCellDef="let p">
                    <div class="product-image">
                      <img
                        [src]="p.image_url"
                        [alt]="p.name"
                        loading="lazy"
                      />
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>PRODUCT</th>
                  <td mat-cell *matCellDef="let p">
                    <div class="name-cell">
                      <span class="name">{{ p.name }}</span>
                      <span class="brand">{{ p.brand }}</span>
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="category">
                  <th mat-header-cell *matHeaderCellDef>CATEGORY</th>
                  <td mat-cell *matCellDef="let p">
                    {{ p.category?.name ?? 'Uncategorised' }}
                  </td>
                </ng-container>

                <ng-container matColumnDef="price">
                  <th mat-header-cell *matHeaderCellDef>PRICE</th>
                  <td mat-cell *matCellDef="let p">
                    <span class="price">
                      R {{ p.price | number: '1.2-2' }}
                    </span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="availability">
                  <th mat-header-cell *matHeaderCellDef>AVAILABILITY</th>
                  <td mat-cell *matCellDef="let p">
                    <span
                      class="status-pill"
                      [class.status-pill--out]="p.availability === 'Out of Stock'"
                      [class.status-pill--low]="p.availability === 'Low Stock'"
                      [class.status-pill--preorder]="p.availability === 'Pre-Order'"
                      [class.status-pill--stock]="p.availability === 'In Stock'"
                    >
                      <span class="status-dot"></span>
                      {{ p.availability }}
                    </span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="published">
                  <th mat-header-cell *matHeaderCellDef>VISIBILITY</th>
                  <td mat-cell *matCellDef="let p">
                    <span
                      class="visibility-pill"
                      [class.visibility-pill--published]="p.published"
                      [class.visibility-pill--hidden]="!p.published"
                    >
                      <mat-icon>
                        {{ p.published ? 'visibility' : 'visibility_off' }}
                      </mat-icon>
                      {{ p.published ? 'Published' : 'Hidden' }}
                    </span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="created">
                  <th mat-header-cell *matHeaderCellDef>DATE ADDED</th>
                  <td mat-cell *matCellDef="let p">
                    <span class="date-cell">
                      {{ p.created_at | date: 'd MMM y' }}
                    </span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let p">
                    <button
                      mat-icon-button
                      [matMenuTriggerFor]="rowMenu"
                      aria-label="Product actions"
                      class="action-button"
                    >
                      <mat-icon>more_horiz</mat-icon>
                    </button>

                    <mat-menu #rowMenu="matMenu">
                      <a
                        mat-menu-item
                        [routerLink]="['/mh-console/products/edit', p.id]"
                      >
                        <mat-icon>edit</mat-icon>
                        Edit product
                      </a>

                      <button mat-menu-item (click)="togglePublished(p)">
                        <mat-icon>
                          {{ p.published ? 'visibility_off' : 'visibility' }}
                        </mat-icon>
                        {{ p.published ? 'Unpublish product' : 'Publish product' }}
                      </button>

                      <button
                        mat-menu-item
                        class="delete-action"
                        (click)="deleteProduct(p)"
                      >
                        <mat-icon>delete_outline</mat-icon>
                        Delete product
                      </button>
                    </mat-menu>
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
              </table>
            </div>
          </div>

          <!-- Mobile product cards -->
          <div class="mobile-catalogue">
            @for (p of rows(); track p.id) {
              <article class="mobile-product-card">
                <div class="mobile-product-card__top">
                  <div class="product-image product-image--mobile">
                    <img [src]="p.image_url" [alt]="p.name" loading="lazy" />
                  </div>

                  <div class="mobile-product-info">
                    <span class="mobile-product-brand">{{ p.brand }}</span>
                    <h3>{{ p.name }}</h3>
                    <strong class="mobile-product-price">
                      R {{ p.price | number: '1.2-2' }}
                    </strong>
                  </div>

                  <button
                    mat-icon-button
                    [matMenuTriggerFor]="mobileMenu"
                    aria-label="Product actions"
                  >
                    <mat-icon>more_vert</mat-icon>
                  </button>

                  <mat-menu #mobileMenu="matMenu">
                    <a
                      mat-menu-item
                      [routerLink]="['/mh-console/products/edit', p.id]"
                    >
                      <mat-icon>edit</mat-icon>
                      Edit product
                    </a>
                    <button mat-menu-item (click)="togglePublished(p)">
                      <mat-icon>
                        {{ p.published ? 'visibility_off' : 'visibility' }}
                      </mat-icon>
                      {{ p.published ? 'Unpublish' : 'Publish' }}
                    </button>
                    <button
                      mat-menu-item
                      class="delete-action"
                      (click)="deleteProduct(p)"
                    >
                      <mat-icon>delete_outline</mat-icon>
                      Delete product
                    </button>
                  </mat-menu>
                </div>

                <div class="mobile-product-card__bottom">
                  <span class="mobile-category">
                    {{ p.category?.name ?? 'Uncategorised' }}
                  </span>

                  <span
                    class="status-pill"
                    [class.status-pill--out]="p.availability === 'Out of Stock'"
                    [class.status-pill--low]="p.availability === 'Low Stock'"
                    [class.status-pill--preorder]="p.availability === 'Pre-Order'"
                    [class.status-pill--stock]="p.availability === 'In Stock'"
                  >
                    <span class="status-dot"></span>
                    {{ p.availability }}
                  </span>

                  <span
                    class="visibility-pill"
                    [class.visibility-pill--published]="p.published"
                    [class.visibility-pill--hidden]="!p.published"
                  >
                    {{ p.published ? 'Published' : 'Hidden' }}
                  </span>
                </div>
              </article>
            }
          </div>

          <mat-paginator
            [length]="total()"
            [pageSize]="pageSize"
            [pageIndex]="page()"
            [pageSizeOptions]="[12, 24, 48]"
            (page)="onPage($event)"
            showFirstLastButtons
          />
        }
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      color: var(--admin-text);
    }

    .products-page {
      display: flex;
      flex-direction: column;
      gap: 25px;
      color: var(--admin-text);
    }

    .products-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
    }

    .heading-copy h1 {
      font-size: 1.8rem;
      font-weight: 750;
      letter-spacing: -0.045em;
      margin: 7px 0 5px;
      color: var(--admin-text);
    }

    .heading-copy p,
    .section-heading p {
      color: var(--admin-muted);
      font-size: 0.88rem;
      margin: 0;
    }

    .eyebrow,
    .section-eyebrow {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--admin-accent);
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.13em;
    }

    .eyebrow-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--admin-accent);
    }

    .add-btn {
      min-height: 44px;
      border-radius: 11px;
      padding: 0 19px;
      background: var(--admin-accent) !important;
      color: white !important;
      font-weight: 700;
    }

    .add-btn mat-icon {
      margin-right: 5px;
    }

    .catalogue-overview {
      min-height: 125px;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      gap: 18px;
      padding: 24px 28px;
      border-radius: 17px;
      background: linear-gradient(110deg, #123b37, #087f70);
      color: white;
    }

    .overview-icon {
      width: 54px;
      height: 54px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      border-radius: 15px;
      background: rgba(255,255,255,0.14);
    }

    .overview-icon mat-icon {
      font-size: 27px;
      width: 27px;
      height: 27px;
    }

    .overview-copy {
      display: flex;
      flex-direction: column;
      gap: 3px;
      position: relative;
      z-index: 1;
    }

    .overview-label {
      font-size: 0.65rem;
      letter-spacing: 0.12em;
      font-weight: 800;
      color: #a8e3d7;
    }

    .overview-copy strong {
      font-size: 2rem;
      line-height: 1.15;
      font-weight: 800;
    }

    .overview-caption {
      font-size: 0.78rem;
      color: rgba(255,255,255,0.75);
    }

    .overview-decoration {
      position: absolute;
      right: 35px;
      top: 15px;
      opacity: 0.09;
      transform: rotate(-15deg);
    }

    .overview-decoration mat-icon {
      font-size: 105px;
      width: 105px;
      height: 105px;
    }

    .catalogue-section {
      background: var(--admin-surface);
      border: 1px solid var(--admin-border);
      border-radius: 17px;
      overflow: hidden;
    }

    .section-heading {
      padding: 23px 24px 17px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .section-heading h2 {
      margin: 5px 0;
      font-size: 1.2rem;
      font-weight: 750;
      letter-spacing: -0.025em;
      color: var(--admin-text);
    }

    .result-count {
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
      padding: 7px 11px;
      border-radius: 8px;
      font-size: 0.75rem;
      font-weight: 750;
      white-space: nowrap;
    }

    .catalogue-toolbar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 24px 19px;
    }

    .search-field {
      width: 100%;
      max-width: 470px;
      border-color: var(--admin-border);
    }

    .search-field mat-icon {
      color: var(--admin-muted);
    }

    .search-btn {
      height: 49px;
      border-radius: 9px;
      border-color: var(--admin-border);
      color: var(--admin-text);
    }

    .desktop-catalogue {
      border-top: 1px solid var(--admin-border);
    }

    .table-scroll {
      overflow-x: auto;
    }

    table {
      width: 100%;
      min-width: 900px;
      background: var(--admin-surface);
    }

    th.mat-mdc-header-cell {
      background: var(--admin-bg);
      color: var(--admin-muted);
      font-size: 0.65rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      border-bottom-color: var(--admin-border);
      white-space: nowrap;
    }

    td.mat-mdc-cell {
      color: var(--admin-text);
      font-size: 0.82rem;
      padding: 10px 10px;
      border-bottom-color: var(--admin-border);
    }

    tr.mat-mdc-row {
      transition: background 0.15s ease;
    }

    tr.mat-mdc-row:hover {
      background: var(--admin-accent-soft);
    }

    .product-image {
      width: 49px;
      height: 49px;
      border: 1px solid var(--admin-border);
      border-radius: 10px;
      overflow: hidden;
      background: var(--admin-bg);
      display: grid;
      place-items: center;
    }

    .product-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .name-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .name {
      font-weight: 750;
      color: var(--admin-text);
    }

    .brand {
      font-size: 0.73rem;
      color: var(--admin-muted);
    }

    .price {
      font-weight: 750;
      white-space: nowrap;
    }

    .date-cell {
      color: var(--admin-muted);
      font-size: 0.77rem;
      white-space: nowrap;
    }

    .status-pill,
    .visibility-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      border-radius: 10px;
      padding: 6px 9px;
      font-size: 0.69rem;
      font-weight: 750;
      white-space: nowrap;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .status-pill--stock {
      color: #16845c;
      background: rgba(22,132,92,0.12);
    }

    .status-pill--low {
      color: #b7791f;
      background: rgba(183,121,31,0.13);
    }

    .status-pill--out {
      color: #d04b4b;
      background: rgba(208,75,75,0.12);
    }

    .status-pill--preorder {
      color: #6575c5;
      background: rgba(101,117,197,0.13);
    }

    .visibility-pill mat-icon {
      width: 14px;
      height: 14px;
      font-size: 14px;
    }

    .visibility-pill--published {
      color: #16845c;
      background: rgba(22,132,92,0.12);
    }

    .visibility-pill--hidden {
      color: var(--admin-muted);
      background: var(--admin-bg);
    }

    .action-button {
      color: var(--admin-muted);
    }

    .delete-action {
      color: #d04b4b !important;
    }

    .mobile-catalogue {
      display: none;
    }

    mat-paginator {
      border-top: 1px solid var(--admin-border);
      background: var(--admin-surface);
      color: var(--admin-text);
    }

    .state,
    .empty-state {
      padding: 55px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      color: var(--admin-muted);
    }

    .state p,
    .empty-state p {
      margin: 0;
      font-size: 0.85rem;
    }

    .state h3,
    .empty-state h3 {
      color: var(--admin-text);
      margin: 0;
      font-size: 1.05rem;
    }

    .state--error {
      color: #d04b4b;
    }

    .state-icon,
    .empty-state__icon {
      width: 58px;
      height: 58px;
      display: grid;
      place-items: center;
      border-radius: 17px;
      background: var(--admin-accent-soft);
      color: var(--admin-accent);
    }

    .empty-state__icon mat-icon {
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    :host ::ng-deep input.mat-mdc-input-element {
      color: var(--admin-text) !important;
    }
    :host ::ng-deep input.mat-mdc-input-element::placeholder {
      color: var(--admin-muted) !important;
      opacity: 1;
    }

    @media (max-width: 900px) {
      .desktop-catalogue {
        display: none;
      }

      .mobile-catalogue {
        display: flex;
        flex-direction: column;
        gap: 11px;
        padding: 0 15px 16px;
      }

      .mobile-product-card {
        padding: 14px;
        border: 1px solid var(--admin-border);
        border-radius: 13px;
        background: var(--admin-surface);
      }

      .mobile-product-card__top {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .product-image--mobile {
        width: 65px;
        height: 65px;
        flex-shrink: 0;
      }

      .mobile-product-info {
        flex: 1;
        min-width: 0;
      }

      .mobile-product-brand {
        display: block;
        color: var(--admin-muted);
        font-size: 0.7rem;
        margin-bottom: 3px;
      }

      .mobile-product-info h3 {
        margin: 0 0 5px;
        color: var(--admin-text);
        font-size: 0.88rem;
        font-weight: 750;
        overflow-wrap: anywhere;
      }

      .mobile-product-price {
        font-size: 0.85rem;
        color: var(--admin-text);
      }

      .mobile-product-card__bottom {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 7px;
        border-top: 1px solid var(--admin-border);
        margin-top: 13px;
        padding-top: 11px;
      }

      .mobile-category {
        color: var(--admin-muted);
        font-size: 0.7rem;
        margin-right: auto;
      }
    }

    @media (max-width: 600px) {
      .products-page {
        gap: 18px;
      }

      .products-heading {
        align-items: flex-start;
      }

      .heading-copy h1 {
        font-size: 1.5rem;
      }

      .products-heading .add-btn {
        width: 100%;
      }

      .catalogue-overview {
        min-height: 105px;
        padding: 18px;
      }

      .overview-decoration {
        right: 10px;
      }

      .section-heading {
        padding: 19px 16px 14px;
      }

      .catalogue-toolbar {
        padding: 0 16px 16px;
        gap: 7px;
      }

      .search-btn {
        min-width: 48px;
        padding: 0 10px;
      }

      .search-btn mat-icon {
        margin: 0;
      }

      .result-count {
        font-size: 0.67rem;
      }
    }
  `],
})
export class AdminProductListComponent {
  private data = inject(AdminDataService);
  private productService = inject(ProductService);
  private dialog = inject(MatDialog);

  readonly pageSize = PAGE_SIZE;
  loading = signal(true);
  error = signal<string | null>(null);
  rows = signal<Product[]>([]);
  total = signal(0);
  page = signal(0);
  search = '';

  displayedColumns = ['image', 'name', 'category', 'price', 'availability', 'published', 'created', 'actions'];

  constructor() {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const result = await this.data.getProducts({
        search: this.search,
        page: this.page(),
        pageSize: PAGE_SIZE,
      });
      this.rows.set(result.rows);
      this.total.set(result.total);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Could not load products');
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

  async togglePublished(p: Product): Promise<void> {
    try {
      await this.data.updateProduct(p.id, { published: !p.published });
      await this.load();
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Could not update visibility');
    }
  }

  deleteProduct(p: Product): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete product?',
        message: `"${p.name}" will be permanently removed from the catalogue. This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
      } as ConfirmDialogData,
    });
    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;
      try {
        await this.data.deleteProduct(p.id);
        await this.load();
      } catch (e) {
        this.error.set(e instanceof Error ? e.message : 'Could not delete the product');
      }
    });
  }
}
