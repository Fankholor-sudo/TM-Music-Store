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
    <div class="list-header">
      <h1>Products</h1>
      <a mat-flat-button class="add-btn" routerLink="/mh-console/products/new">
        <mat-icon>add</mat-icon> New product
      </a>
    </div>

    <div class="toolbar">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search-field">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput placeholder="Search by name or brand" [(ngModel)]="search" (keydown.enter)="onSearch()" />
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
        <div class="state">No products found.</div>
      </mat-card>
    } @else {
      <mat-card class="table-card">
        <div class="table-scroll">
          <table mat-table [dataSource]="rows()">
            <ng-container matColumnDef="image">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let p">
                <img [src]="p.image_url" [alt]="p.name" class="thumb" loading="lazy" />
              </td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Product</th>
              <td mat-cell *matCellDef="let p">
                <div class="name-cell">
                  <span class="name">{{ p.name }}</span>
                  <span class="brand">{{ p.brand }}</span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="category">
              <th mat-header-cell *matHeaderCellDef>Category</th>
              <td mat-cell *matCellDef="let p">{{ p.category?.name ?? '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="price">
              <th mat-header-cell *matHeaderCellDef>Price</th>
              <td mat-cell *matCellDef="let p">R {{ p.price | number: '1.2-2' }}</td>
            </ng-container>
            <ng-container matColumnDef="availability">
              <th mat-header-cell *matHeaderCellDef>Availability</th>
              <td mat-cell *matCellDef="let p">
                <mat-chip-option class="chip" [class.chip--out]="p.availability === 'Out of Stock'" [selected]="false">
                  {{ p.availability }}
                </mat-chip-option>
              </td>
            </ng-container>
            <ng-container matColumnDef="published">
              <th mat-header-cell *matHeaderCellDef>Visibility</th>
              <td mat-cell *matCellDef="let p">
                <mat-chip-option class="chip" [class.chip--paid]="p.published" [selected]="false">
                  {{ p.published ? 'Published' : 'Hidden' }}
                </mat-chip-option>
              </td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Added</th>
              <td mat-cell *matCellDef="let p">{{ p.created_at | date: 'd MMM y' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let p">
                <button mat-icon-button [matMenuTriggerFor]="rowMenu" aria-label="Product actions">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #rowMenu="matMenu">
                  <a mat-menu-item [routerLink]="['/mh-console/products/edit', p.id]">
                    <mat-icon>edit</mat-icon> Edit
                  </a>
                  <button mat-menu-item (click)="togglePublished(p)">
                    <mat-icon>{{ p.published ? 'visibility_off' : 'visibility' }}</mat-icon>
                    {{ p.published ? 'Unpublish' : 'Publish' }}
                  </button>
                  <button mat-menu-item (click)="deleteProduct(p)">
                    <mat-icon>delete</mat-icon> Delete
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
          </table>
        </div>
        <mat-paginator
          [length]="total()"
          [pageSize]="pageSize"
          [pageIndex]="page()"
          [pageSizeOptions]="[12, 24, 48]"
          (page)="onPage($event)"
          showFirstLastButtons
        />
      </mat-card>
    }
  `,
  styles: [
    `
      .list-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
        gap: 12px;
        flex-wrap: wrap;
      }
      h1 {
        font-size: 1.4rem;
        font-weight: 600;
        margin: 0;
      }
      .add-btn {
        background: #00796b;
      }
      .toolbar {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
      }
      .search-field {
        flex: 1;
        max-width: 360px;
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
        min-width: 860px;
      }
      .thumb {
        width: 44px;
        height: 44px;
        object-fit: cover;
        border-radius: 6px;
        background: #f4f6f8;
      }
      .name-cell {
        display: flex;
        flex-direction: column;
      }
      .name {
        font-weight: 500;
      }
      .brand {
        font-size: 0.78rem;
        color: #5a6572;
      }
      .chip {
        border-radius: 12px;
        font-size: 0.75rem;
        background: #eceff1;
        color: #455a64;
      }
      .chip--out {
        background: #fff3e0;
        color: #e65100;
      }
      .chip--paid {
        background: #e8f5e9;
        color: #2e7d32;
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
