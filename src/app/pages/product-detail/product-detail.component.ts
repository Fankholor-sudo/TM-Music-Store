import { Component, signal, inject, OnInit, PendingTasks } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { Meta, Title } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';

import { ProductService } from '@/app/services/product.service';
import { WhatsAppService } from '@/app/services/whatsapp.service';
import { CartService } from '@/app/services/cart.service';
import { Product } from '@/app/models/product.model';
import { ProductCardComponent } from '@/app/components/product-card/product-card.component';


@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ProductCardComponent,
  ],
  template: `
    <div class="tm-container detail-page">
      @if (product(); as p) {
        <nav class="breadcrumb">
          <a routerLink="/">Home</a>
          <mat-icon>chevron_right</mat-icon>
          <a routerLink="/shop">Shop</a>
          @if (p.category) {
            <mat-icon>chevron_right</mat-icon>
            <a [routerLink]="['/categories', p.category.slug]">{{ p.category.name }}</a>
          }
          <mat-icon>chevron_right</mat-icon>
          <span>{{ p.name }}</span>
        </nav>

        <div class="detail-grid">
          <div class="detail-images">
            <div class="main-img-wrap">
              <img [src]="activeImage()" [alt]="p.name" class="main-img" />
              <span [class]="'tm-badge ' + badgeClass(p.availability)">{{
                p.availability
              }}</span>
            </div>
            @if (allImages(p).length > 1) {
              <div class="thumbs">
                @for (img of allImages(p); track img) {
                  <button
                    class="thumb"
                    [class.active]="img === activeImage()"
                    (click)="selectImage(img, $index)"
                  >
                    <img [src]="img" [alt]="p.name" />
                  </button>
                }
              </div>
            }
          </div>

          <div class="detail-info">
            <div class="detail-brand">{{ p.brand }}</div>
            <h1 class="detail-name">{{ p.name }}</h1>
            <div class="detail-price-row">
              <span class="tm-price detail-price">R{{ p.price.toFixed(2) }}</span>
              @if (p.category) {
                <a [routerLink]="['/categories', p.category.slug]" class="detail-cat">
                  <mat-icon>category</mat-icon> {{ p.category.name }}
                </a>
              }
            </div>
            <p class="detail-desc">{{ p.description }}</p>

            <div class="detail-qty-section">
              <div class="detail-qty">
                <button
                  mat-icon-button
                  class="detail-qty__btn"
                  (click)="decrementQty()"
                  aria-label="Decrease quantity"
                >
                  <mat-icon>remove</mat-icon>
                </button>
                <span class="detail-qty__value">{{ selectedQty() }}</span>
                <button
                  mat-icon-button
                  class="detail-qty__btn"
                  (click)="incrementQty()"
                  aria-label="Increase quantity"
                >
                  <mat-icon>add</mat-icon>
                </button>
              </div>
              <button
                mat-flat-button
                class="detail-add-cart-btn"
                [class]="p.availability === 'Out of Stock' ? 'tm-secondary-btn': 'tm-primary-btn'"
                (click)="addToCart(p)"
                [disabled]="p.availability === 'Out of Stock'"
              >
                <mat-icon>add_shopping_cart</mat-icon> Add to Cart
              </button>
              <div class="detail-actions">
                <a
                  mat-stroked-button
                  class="tm-outline-btn"
                  [href]="whatsapp.contactUrl(
                    'I am interested in ordering:',
                    p,
                    activeImageIndex()
                  )"
                  target="_blank"
                  rel="noopener"
                >
                  <mat-icon>help_outline</mat-icon> Ask a Question
                </a>
              </div>
            </div>

            @if (addedToCartMsg()) {
              <div class="detail-added-msg">
                <mat-icon>check_circle</mat-icon>
                {{ addedToCartMsg() }}
                <a routerLink="/cart" class="detail-added-link">View Cart</a>
              </div>
            }

            @if (hasSpecs(p)) {
              <div class="specs">
                <h3>Specifications</h3>
                <table>
                  @for (entry of specEntries(p); track entry.key) {
                    <tr>
                      <td class="specs__key">{{ entry.key }}</td>
                      <td class="specs__val">{{ entry.value }}</td>
                    </tr>
                  }
                </table>
              </div>
            }

            <div class="delivery-info">
              <div class="delivery-info__icon">
                <mat-icon>local_shipping</mat-icon>
              </div>
              <div class="delivery-info__content">
                <p>
                  <strong>Estimated delivery: 7–10 business days</strong>
                </p>
                <span>Fast and reliable delivery across South Africa.</span>
              </div>
              <div class="delivery-info__location">
                <span class="delivery-info__flag">🇿🇦</span>
                <span>South Africa</span>
              </div>
            </div>
            
            <div class="trust-features">
              <div class="trust-feature">
                <mat-icon>verified_user</mat-icon>
                <div class="trust-feature__text">
                  <strong>Secure Payments</strong>
                  <span>Your data is safe</span>
                </div>
              </div>
              <div class="trust-feature">
                <mat-icon>headset_mic</mat-icon>
                <div class="trust-feature__text">
                  <strong>Customer Assistance</strong>
                  <span>We're here to help</span>
                </div>
              </div>
              <div class="trust-feature">
                <mat-icon>workspace_premium</mat-icon>
                <div class="trust-feature__text">
                  <strong>Quality Products</strong>
                  <span>Shop with confidence</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        @if (related().length) {
          <section class="related">
            <h2 class="tm-section-title">You may also like</h2>
            <div class="products-grid">
              @for (rel of related(); track rel.id) {
                <app-product-card [product]="rel" />
              }
            </div>
          </section>
        }
      } @else if (loading()) {
        <div class="state-msg">Loading product...</div>
      } @else {
        <div class="state-msg">
          <mat-icon>search_off</mat-icon>
          <h2>Product not found</h2>
          <p>The product you're looking for doesn't exist or may have been removed.</p>
          <a mat-flat-button class="tm-primary-btn" routerLink="/shop">Back to Shop</a>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .detail-page {
        padding: 24px 24px 64px;
      }
      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 0.82rem;
        color: var(--tm-text-muted);
        margin-bottom: 24px;
        flex-wrap: wrap;
      }
      .breadcrumb a {
        color: var(--tm-primary);
        text-decoration: none;
      }
      .breadcrumb a:hover {
        text-decoration: underline;
      }
      .breadcrumb mat-icon {
        font-size: 1.1rem;
        width: 1.1rem;
        height: 1.1rem;
      }
      .breadcrumb span {
        color: var(--tm-text);
        font-weight: 500;
      }
      .detail-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 40px;
      }
      .main-img-wrap {
        position: relative;
        border-radius: var(--tm-radius);
        overflow: hidden;
        border: 1px solid var(--tm-border);
        background: var(--tm-surface);
        aspect-ratio: 1;
      }
      .main-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .main-img-wrap .tm-badge {
        position: absolute;
        top: 14px;
        left: 14px;
      }
      .thumbs {
        display: flex;
        gap: 10px;
        margin-top: 12px;
        flex-wrap: wrap;
      }
      .thumb {
        width: 72px;
        height: 72px;
        border-radius: var(--tm-radius-sm);
        overflow: hidden;
        border: 2px solid var(--tm-border);
        background: none;
        cursor: pointer;
        padding: 0;
        transition: border-color 0.15s ease;
      }
      .thumb.active {
        border-color: var(--tm-primary);
      }
      .thumb img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .detail-brand {
        font-size: 0.8rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--tm-text-muted);
        margin-bottom: 6px;
      }
      .detail-name {
        font-size: 1.75rem;
        font-weight: 700;
        margin: 0 0 14px;
        line-height: 1.25;
      }
      .detail-price-row {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 20px;
        flex-wrap: wrap;
      }
      .detail-price {
        font-size: 1.6rem;
      }
      .detail-cat {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 0.85rem;
        color: var(--tm-primary);
        text-decoration: none;
        background: rgba(0, 121, 107, 0.08);
        padding: 5px 12px;
        border-radius: 999px;
      }
      .detail-cat:hover {
        text-decoration: none;
        background: rgba(0, 121, 107, 0.14);
      }
      .detail-cat mat-icon {
        font-size: 1rem;
        width: 1rem;
        height: 1rem;
      }
      .detail-desc {
        font-size: 0.95rem;
        line-height: 1.7;
        color: var(--tm-text-muted);
        margin: 0 0 28px;
      }
      .detail-qty-section {
        gap: 16px;
        display: flex;
        align-items: center;
        margin-bottom: 16px;
        flex-wrap: wrap;
      }
      .detail-qty {
        gap: 4px;
        display: flex;
        align-items: center;
        background: var(--tm-bg);
        border-radius: var(--tm-radius-sm);
        padding: 2px;
      }
      .detail-qty__btn mat-icon {
        width: 18px;
        height: 18px;
        font-size: 18px;
        line-height: 18px;
      }
      .detail-qty__btn {
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .detail-qty__value {
        min-width: 32px;
        text-align: center;
        font-weight: 600;
        font-size: 1rem;
      }
      .detail-add-cart-btn {
        height: 38px;
        font-size: 1rem;
        padding: 0 24px;
        flex: 1;
        min-width: 180px;
      }
      .detail-added-msg {
        gap: 8px;
        display: flex;
        align-items: center;
        background: rgba(0, 121, 107, 0.06);
        border: 1px solid rgba(0, 121, 107, 0.2);
        border-radius: var(--tm-radius-sm);
        padding: 10px 14px;
        font-size: 0.88rem;
        color: var(--tm-primary-dark);
        margin-bottom: 20px;
      }
      .detail-added-msg mat-icon {
        color: var(--tm-primary);
        flex-shrink: 0;
      }
      .detail-added-link {
        margin-left: auto;
        font-weight: 600;
      }
      .detail-actions {
        gap: 12px;
        display: flex;
        flex-direction: column;
      }
      .detail-actions a {
        width: 100%;
        justify-content: center;
      }
      @media (min-width: 600px) {
        .detail-actions {
          flex-direction: row;
        }
        .detail-actions a {
          width: auto;
          flex: 1;
        }
      }
      .specs {
        border-top: 1px solid var(--tm-border);
        padding-top: 24px;
      }
      .specs h3 {
        margin: 0 0 14px;
        font-size: 1.1rem;
      }
      .specs table {
        width: 100%;
        border-collapse: collapse;
      }
      .specs tr {
        border-bottom: 1px solid var(--tm-border);
      }
      .specs td {
        padding: 10px 0;
        font-size: 0.9rem;
      }
      .specs__key {
        font-weight: 600;
        width: 45%;
        color: var(--tm-text);
      }
      .specs__val {
        color: var(--tm-text-muted);
      }

      /* Delivery Information */
      .delivery-info {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-top: 24px;
        padding: 18px;
        background: rgba(0, 121, 107, 0.06);
        border: 1px solid rgba(0, 121, 107, 0.18);
        border-radius: var(--tm-radius);
      }
      .delivery-info__location {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        color: var(--tm-primary);
        font-size: 0.85rem;
        font-weight: 700;
      }

      .delivery-info__flag {
        font-size: 1.2rem;
        line-height: 1;
      }
      .delivery-info__icon {
        width: 48px;
        height: 48px;
        min-width: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 121, 107, 0.12);
        border-radius: 50%;
        color: var(--tm-primary);
      }
      .delivery-info__icon mat-icon {
        font-size: 26px;
        width: 26px;
        height: 26px;
      }
      .delivery-info__content h3 {
        margin: 0 0 6px;
        font-size: 1rem;
        font-weight: 700;
      }
      .delivery-info__content p {
        margin: 0 0 4px;
        font-size: 0.9rem;
        color: var(--tm-text);
      }
      .delivery-info__content span {
        font-size: 0.82rem;
        line-height: 1.5;
        color: var(--tm-text-muted);
      }

      /* Trust Features */
      .trust-features {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        margin-top: 24px;
        padding: 12px 0;
      }
      .trust-feature {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 8px 14px;
        border-right: 1px solid var(--tm-border);
      }
      .trust-feature:last-child {
        border-right: none;
      }
      .trust-feature > mat-icon {
        flex-shrink: 0;
        color: var(--tm-primary);
        font-size: 38px;
        width: 38px;
        height: 38px;
      }
      .trust-feature__text {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .trust-feature__text strong {
        color: var(--tm-text);
        font-size: 0.9rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .trust-feature__text span {
        color: var(--tm-text-muted);
        font-size: 0.8rem;
        white-space: nowrap;
      }
      .related {
        margin-top: 64px;
        border-top: 1px solid var(--tm-border);
        padding-top: 40px;
      }
      .products-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 20px;
      }
      .state-msg {
        text-align: center;
        padding: 80px 20px;
        color: var(--tm-text-muted);
      }
      .state-msg mat-icon {
        font-size: 3rem;
        width: 3rem;
        height: 3rem;
        margin-bottom: 8px;
      }
      .state-msg h2 {
        margin: 0 0 8px;
        color: var(--tm-text);
      }
      .state-msg p {
        margin: 0 0 20px;
      }

      @media (max-width: 800px) {
        .detail-grid {
          grid-template-columns: 1fr;
          gap: 24px;
        }
        .detail-name {
          font-size: 1.4rem;
        }
        .detail-price {
          font-size: 1.3rem;
        }
        .products-grid {
          grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        }
      }
      @media (max-width: 480px) {
        .detail-page {
          padding: 16px 12px;
        }
        .breadcrumb {
          margin-bottom: 16px;
        }
        .detail-name {
          font-size: 1.25rem;
        }
        .thumb {
          width: 56px;
          height: 56px;
        }
        .delivery-info {
          padding: 14px;
          gap: 12px;
        }
        .delivery-info__icon {
          width: 42px;
          height: 42px;
          min-width: 42px;
        }
        .trust-features {
          gap: 8px;
        }
        .trust-feature {
          padding: 12px 4px;
        }
        .trust-feature span {
          font-size: 0.68rem;
        }
      }
      @media (max-width: 600px) {
        .trust-features {
          grid-template-columns: 1fr;
          gap: 8px;
        }
        .trust-feature {
          justify-content: flex-start;
          border-right: none;
          border-bottom: 1px solid var(--tm-border);
          padding: 12px 8px;
        }
        .trust-feature:last-child {
          border-bottom: none;
        }
        .delivery-info__location {
          display: none;
        }
      }
    `,
  ],
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productsService = inject(ProductService);
  private pendingTasks = inject(PendingTasks);
  private meta = inject(Meta);
  private title = inject(Title);
  private document = inject(DOCUMENT);

  whatsapp = inject(WhatsAppService);
  private cartService = inject(CartService);

  product = signal<Product | null>(null);
  related = signal<Product[]>([]);
  activeImage = signal<string>('');
  activeImageIndex = signal(0);
  loading = signal(true);
  selectedQty = signal(1);
  addedToCartMsg = signal('');

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (!slug) {
        this.loading.set(false);
        return;
      }
      const imgParam = this.route.snapshot.queryParamMap.get('img');
      const imgIndex = imgParam ? Math.max(0, parseInt(imgParam, 10) || 0) : 0;
      this.loading.set(true);

      this.pendingTasks.run(async () => {
        try {
          const p = await firstValueFrom(
            this.productsService.getProductBySlug(slug)
          );

          this.product.set(p);

          const images = p ? this.allImages(p) : [];
          const clampedIndex = Math.min(imgIndex, images.length - 1);

          this.activeImageIndex.set(clampedIndex);
          this.activeImage.set(
            images[clampedIndex] ?? p?.image_url ?? ''
          );

          if (p) {
            this.updateProductMetadata(p);
            this.loadRelated(p);
          }
        } catch (error) {
          console.error('Failed to load product:', error);
          this.product.set(null);
        } finally {
          this.loading.set(false);
        }
      });
    });
  }

  private updateProductMetadata(p: Product): void {
    const siteUrl = 'https://www.musohive.co.za';

    const imgParam = this.route.snapshot.queryParamMap.get('img');
    const imgIndex = imgParam ? Math.max(0, parseInt(imgParam, 10) || 0) : 0;

    const images = this.allImages(p);
    const clampedIndex = Math.min(imgIndex, Math.max(images.length - 1, 0));
    const imageUrl = images[clampedIndex] || p.image_url;
    const productUrl = `${siteUrl}/products/${p.slug}${ clampedIndex > 0 ? `?img=${clampedIndex}` : '' }`;

    const title = `${p.name} | MusoHive`;
    const description = (p.description || `Shop ${p.name} from MusoHive.`).slice(0, 300);

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
    this.meta.updateTag({ property: 'og:site_name', content: 'MusoHive' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:image', content: imageUrl });
    this.meta.updateTag({ property: 'og:url', content: productUrl });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: imageUrl });

    let canonical = this.document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );

    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }

    canonical.href = `${siteUrl}/products/${p.slug}`;
  }

  private loadRelated(p: Product): void {
    this.productsService
      .getProducts({ category: p.category_id ?? undefined, sort: 'recommended' })
      .subscribe((prods) => {
        this.related.set(prods.filter((x) => x.id !== p.id).slice(0, 4));
      });
  }

  allImages(p: Product): string[] {
    return [p.image_url, ...p.additional_images];
  }

  selectImage(img: string, index: number): void {
    this.activeImage.set(img);
    this.activeImageIndex.set(index);

    const p = this.product();
    if (p) { this.updateProductMetadata(p); }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: index > 0 ? { img: index } : null,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  incrementQty(): void {
    if (this.selectedQty() < 99) {
      this.selectedQty.set(this.selectedQty() + 1);
    }
  }

  decrementQty(): void {
    if (this.selectedQty() > 1) {
      this.selectedQty.set(this.selectedQty() - 1);
    }
  }

  addToCart(p: Product): void {
    this.cartService.addToCart(p, this.selectedQty(), this.activeImage());
    this.addedToCartMsg.set('Added to cart!');
    setTimeout(() => this.addedToCartMsg.set(''), 3000);
  }

  hasSpecs(p: Product): boolean {
    return Object.keys(p.specifications).length > 0;
  }

  specEntries(p: Product): { key: string; value: string }[] {
    return Object.entries(p.specifications).map(([key, value]) => ({
      key,
      value,
    }));
  }

  badgeClass(availability: string): string {
    switch (availability) {
      case 'In Stock':
        return 'tm-badge--in-stock';
      case 'Low Stock':
        return 'tm-badge--low-stock';
      case 'Out of Stock':
        return 'tm-badge--out-of-stock';
      case 'Pre-Order':
        return 'tm-badge--pre-order';
      default:
        return 'tm-badge--in-stock';
    }
  }
}