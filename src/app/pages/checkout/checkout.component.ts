import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
} from "@angular/core";
import { debounceTime, Subject, Subscription } from "rxjs";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import { RouterLink } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatRadioModule } from "@angular/material/radio";
import { MatDividerModule } from "@angular/material/divider";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatCardModule } from "@angular/material/card";
import { FormsModule } from "@angular/forms";

import { environment } from "@/environments/environment";
import { CartService } from "@/app/services/cart.service";
import { PaystackService } from "@/app/services/paystack.service";
import { CreateOrderPayload, OrderService } from "@/app/services/order.service";
import { GeoapifyPlace, GeoapifyService } from "@/app/services/geoapify.service";
import { MapPickerModalComponent } from "@/app/components/map-picker-modal/map-picker-modal.component";

interface PepStore {
  name: string;
  address: string;
}

@Component({
  selector: "app-checkout",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatDividerModule,
    MatProgressBarModule,
    MatCardModule,
    FormsModule,
    MapPickerModalComponent,
  ],
  template: `
    <div class="tm-container checkout-page">
      <h1 class="checkout-page__title">Checkout</h1>

      @if (cart.totalItems() === 0 && !orderSuccess()) {
        <div class="checkout-empty">
          <mat-icon>shopping_cart</mat-icon>
          <h2>Your cart is empty</h2>
          <p>Add some products before checking out.</p>
          <a mat-flat-button class="tm-primary-btn" routerLink="/shop">
            Browse Shop
          </a>
        </div>
      } @else if (orderSuccess()) {
        <div class="checkout-success">
          <mat-icon class="success-icon">check_circle</mat-icon>
          <h2>Order Confirmed!</h2>
          <p>
            Thank you for your purchase. A confirmation email has been sent to
            <strong>{{ successEmail() }}</strong
            >.
          </p>
          <div class="success-order-ref">
            <b>Order Reference:</b>
            <strong>{{ successReference() }}</strong>
          </div>
          <a mat-flat-button class="tm-primary-btn" routerLink="/shop">
            Continue Shopping
          </a>
        </div>
      } @else {
        <form (ngSubmit)="onSubmit()" #checkoutForm="ngForm">
          <div class="checkout-layout">
            <div class="checkout-form-side">
              <section class="checkout-section">
                <h2 class="checkout-section__title">
                  <span class="checkout-section__num">1</span>
                  Customer Details
                </h2>
                <div class="form-grid">
                  <mat-form-field
                    appearance="outline"
                    subscriptSizing="dynamic"
                  >
                    <mat-label>First Name</mat-label>
                    <input
                      matInput
                      name="firstName"
                      [(ngModel)]="firstName"
                      required
                      #firstNameInput="ngModel"
                    />
                    @if (firstNameInput.invalid && firstNameInput.touched) {
                      <mat-error>First name is required</mat-error>
                    }
                  </mat-form-field>
                  <mat-form-field
                    appearance="outline"
                    subscriptSizing="dynamic"
                  >
                    <mat-label>Last Name</mat-label>
                    <input
                      matInput
                      name="lastName"
                      [(ngModel)]="lastName"
                      required
                      #lastNameInput="ngModel"
                    />
                    @if (lastNameInput.invalid && lastNameInput.touched) {
                      <mat-error>Last name is required</mat-error>
                    }
                  </mat-form-field>
                  <mat-form-field
                    appearance="outline"
                    subscriptSizing="dynamic"
                  >
                    <mat-label>Email</mat-label>
                    <input
                      matInput
                      type="email"
                      name="email"
                      [(ngModel)]="email"
                      required
                      email
                      #emailInput="ngModel"
                    />
                    @if (emailInput.invalid && emailInput.touched) {
                      <mat-error>
                        {{
                          emailInput.errors?.["email"]
                            ? "Enter a valid email"
                            : "Email is required"
                        }}
                      </mat-error>
                    }
                  </mat-form-field>
                  <mat-form-field
                    appearance="outline"
                    subscriptSizing="dynamic"
                  >
                    <mat-label>Phone Number</mat-label>
                    <input
                      matInput
                      type="tel"
                      name="phone"
                      [(ngModel)]="phone"
                      required
                      placeholder="e.g. 0821234567"
                      #phoneInput="ngModel"
                    />
                    @if (phoneInput.invalid && phoneInput.touched) {
                      <mat-error>Phone number is required</mat-error>
                    }
                  </mat-form-field>
                </div>
              </section>

              <section class="checkout-section">
                <h2 class="checkout-section__title">
                  <span class="checkout-section__num">2</span>
                  Shipping Method
                </h2>
                <mat-radio-group
                  name="shippingMethod"
                  [ngModel]="shippingMethod()"
                  (ngModelChange)="shippingMethod.set($event)"
                  class="shipping-radio-group"
                >
                  <div class="shipping-option-wrapper shipping-option-wrapper--disabled">
                    <mat-radio-button value="pep_store" class="shipping-radio">
                      <div class="shipping-option">
                        <div class="shipping-option__title">Collect at a Pep-Store - R30.00</div>
                        <div class="shipping-option__desc">
                          Choose the nearest Pep-Store for collection.
                        </div>
                      </div>
                    </mat-radio-button>
                    <div class="coming-soon-overlay">
                      <span>COMING SOON</span>
                    </div>
                  </div>

                  <mat-radio-button value="door_delivery" class="shipping-radio">
                    <div class="shipping-option">
                      <div class="shipping-option__title">Door Delivery - R60.00</div>
                      <div class="shipping-option__desc">
                        We deliver to your door. Enter your address or select
                        your location on the map.
                      </div>
                    </div>
                  </mat-radio-button>
                </mat-radio-group>

                @if (shippingMethod() === "pep_store") {
                  <div class="shipping-details">
                    <mat-form-field
                      appearance="outline"
                      class="full-width"
                      subscriptSizing="dynamic"
                    >
                      <mat-label>Select your nearest Pep-Store</mat-label>
                      <mat-select
                        name="pepStore"
                        [(ngModel)]="pepStoreLocation"
                        required
                        #pepStoreInput="ngModel"
                      >
                        @for (store of pepStores(); track store.name) {
                          <mat-option [value]="store.name">
                            {{ store.name }} — {{ store.address }}
                          </mat-option>
                        }
                      </mat-select>
                      @if (pepStoreInput.invalid && pepStoreInput.touched) {
                        <mat-error>Please select a Pep-Store</mat-error>
                      }
                    </mat-form-field>
                    <p class="shipping-note">
                      You will be notified when your order is ready for
                      collection.
                    </p>
                  </div>
                }

                @if (shippingMethod() === "door_delivery") {
                  <div class="shipping-details">
                    <mat-form-field
                      appearance="outline"
                      class="full-width"
                      subscriptSizing="dynamic"
                    >
                      <mat-label>Street Address</mat-label>
                      <input
                        matInput
                        type="text"
                        name="deliveryAddress"
                        [(ngModel)]="deliveryAddress"
                        required
                        placeholder="Start typing your address…"
                        (ngModelChange)="onAddressInput($event)"
                        (blur)="onAddressBlur()"
                        #addrInput="ngModel"
                      />
                      @if (addrInput.invalid && addrInput.touched) {
                        <mat-error>Delivery address is required</mat-error>
                      }
                    </mat-form-field>
                    @if (addressSuggestions().length > 0 && showSuggestions()) {
                      <div class="addr-suggestions">
                        @for (
                          place of addressSuggestions();
                          track place.formatted
                        ) {
                          <button
                            type="button"
                            class="addr-suggestion"
                            (mousedown)="
                              $event.preventDefault(); selectAddress(place)
                            "
                          >
                            <mat-icon>location_on</mat-icon>
                            <span>{{ place.formatted }}</span>
                          </button>
                        }
                      </div>
                    }
                    <div class="form-grid">
                      <mat-form-field
                        appearance="outline"
                        subscriptSizing="dynamic"
                      >
                        <mat-label>City</mat-label>
                        <input
                          matInput
                          name="deliveryCity"
                          [(ngModel)]="deliveryCity"
                          required
                          #cityInput="ngModel"
                        />
                        @if (cityInput.invalid && cityInput.touched) {
                          <mat-error>City is required</mat-error>
                        }
                      </mat-form-field>
                      <mat-form-field
                        appearance="outline"
                        subscriptSizing="dynamic"
                      >
                        <mat-label>Postal Code</mat-label>
                        <input
                          matInput
                          name="deliveryPostalCode"
                          [(ngModel)]="deliveryPostalCode"
                          required
                          #postalInput="ngModel"
                        />
                        @if (postalInput.invalid && postalInput.touched) {
                          <mat-error>Postal code is required</mat-error>
                        }
                      </mat-form-field>
                    </div>
                    <div class="map-section">
                      <div class="map-section__header">
                        <mat-icon>location_on</mat-icon>
                        <span>Select your location on the map</span>
                        <button
                          type="button"
                          mat-stroked-button
                          class="tm-outline-btn map-btn"
                          (click)="openMapPicker()"
                        >
                          <mat-icon>map</mat-icon> Open Map
                        </button>
                      </div>
                      @if (mapLat() !== null && mapLng() !== null) {
                        <div class="map-coords">
                          Location selected: {{ mapLat()!.toFixed(5) }},
                          {{ mapLng()!.toFixed(5) }}
                          <button
                            type="button"
                            mat-button
                            class="map-clear"
                            (click)="clearMapLocation()"
                          >
                            <mat-icon>close</mat-icon> Clear
                          </button>
                        </div>
                      } @else {
                        <p class="map-hint">
                          Click "Open Map" to pin your exact location for easier
                          delivery.
                        </p>
                      }
                      @if (showMap()) {
                        <app-map-picker-modal
                          [initialLat]="mapLat()"
                          [initialLng]="mapLng()"
                          (locationSelected)="onMapLocationSelected($event)"
                          (close)="closeMapPicker()"
                        ></app-map-picker-modal>
                      }
                    </div>
                  </div>
                }
              </section>

              <section class="checkout-section">
                <h2 class="checkout-section__title">
                  <span class="checkout-section__num">3</span>
                  Payment
                </h2>
                <div class="payment-info">
                  <mat-icon class="payment-info__icon">lock</mat-icon>
                  <p>
                    You will be redirected to Paystack's secure payment page to
                    complete your purchase. Your payment is processed securely
                    by Paystack, we never see your card details.
                  </p>
                </div>
              </section>
            </div>

            <aside class="checkout-summary">
              <h2 class="checkout-summary__title">Order Summary</h2>
              <div class="checkout-summary__items">
                @for (item of cart.cartItems(); track item.product_id) {
                  <div class="summary-item">
                    <img
                      [src]="item.image_url"
                      [alt]="item.name"
                      class="summary-item__img"
                    />
                    <div class="summary-item__info">
                      <div class="summary-item__name">{{ item.name }}</div>
                      <div class="summary-item__qty">
                        Qty: {{ item.quantity }}
                      </div>
                    </div>
                    <div class="summary-item__price">
                      R{{ (item.price * item.quantity).toFixed(2) }}
                    </div>
                  </div>
                }
              </div>
              <mat-divider />
              <div class="checkout-summary__row">
                <span>Subtotal</span>
                <span>R{{ cart.subtotal().toFixed(2) }}</span>
              </div>
              <div class="checkout-summary__row">
                <span>Shipping</span>
                <span>R{{ shippingCost().toFixed(2) }}</span>
              </div>
              <mat-divider />
              <div class="checkout-summary__row checkout-summary__row--total">
                <span>Total</span>
                <span>R{{ total().toFixed(2) }}</span>
              </div>
              <button
                mat-flat-button
                [class]="
                  checkoutForm.invalid || processing()
                    ? 'tm-secondary-btn'
                    : 'tm-primary-btn'
                "
                class="checkout-summary__pay-btn"
                type="submit"
                [disabled]="checkoutForm.invalid || processing()"
              >
                @if (processing()) {
                  <ng-container
                    ><mat-icon class="spin">sync</mat-icon>
                    Processing...</ng-container
                  >
                } @else {
                  <ng-container
                    ><mat-icon>lock</mat-icon> R{{
                      total().toFixed(2)
                    }}</ng-container
                  >
                }
              </button>
              @if (errorMessage()) {
                <div class="checkout-error">
                  <mat-icon>error_outline</mat-icon>
                  {{ errorMessage() }}
                </div>
              }
            </aside>
          </div>
        </form>
      }
    </div>
  `,
  styles: [
    `
      .checkout-page {
        padding: 24px 24px 64px;
      }
      .checkout-page__title {
        font-size: 1.75rem;
        font-weight: 700;
        margin: 0 0 28px;
      }
      .checkout-empty,
      .checkout-success {
        text-align: center;
        padding: 80px 20px;
        color: var(--tm-text-muted);
      }
      .checkout-empty mat-icon,
      .checkout-success .success-icon {
        font-size: 4rem;
        width: 4rem;
        height: 4rem;
        margin-bottom: 12px;
      }
      .checkout-success .success-icon {
        color: var(--tm-primary);
      }
      .checkout-success h2 {
        color: var(--tm-text);
        margin: 0 0 12px;
      }
      .checkout-success p {
        margin: 0 0 16px;
        max-width: 420px;
        margin-left: auto;
        margin-right: auto;
      }
      .checkout-success a {
        height: 50px;
        text-decoration: none;
      }
      .success-order-ref {
        gap: 16px;
        padding: 16px;
        margin: 0 14px;
        display: inline-flex;
        align-items: center;
        font-size: 0.95rem;
        background: var(--tm-surface);
        border: 1px solid var(--tm-border);
        border-radius: var(--tm-radius);
      }
      .success-order-ref strong {
        color: var(--tm-primary);
      }
      .checkout-layout {
        display: grid;
        grid-template-columns: 1fr 360px;
        gap: 28px;
        align-items: start;
      }
      .checkout-form-side {
        display: flex;
        flex-direction: column;
        gap: 24px;
      }
      .checkout-section {
        background: var(--tm-surface);
        border: 1px solid var(--tm-border);
        border-radius: var(--tm-radius);
        padding: 24px;
      }
      .checkout-section__title {
        font-size: 1.1rem;
        font-weight: 700;
        margin: 0 0 20px;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .checkout-section__num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: var(--tm-primary);
        color: #fff;
        font-size: 0.8rem;
        font-weight: 700;
        flex-shrink: 0;
      }
      .form-grid {
        display: grid;
        margin-top: 12px;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
      .full-width {
        width: 100%;
      }
      .shipping-radio-group {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .shipping-radio {
        display: flex;
        align-items: flex-start;
      }
      .shipping-option {
        padding: 4px 0;
      }
      .shipping-option__title {
        font-weight: 600;
        font-size: 0.95rem;
        color: var(--tm-text);
      }
      .shipping-option__desc {
        font-size: 0.85rem;
        color: var(--tm-text-muted);
        margin-top: 2px;
      }
      .shipping-details {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 1px solid var(--tm-border);
      }
      .shipping-note {
        font-size: 0.85rem;
        color: var(--tm-text-muted);
        margin: 8px 0 0;
      }

          .shipping-option-wrapper {
            position: relative;
            width: 100%;
            border: 1px solid var(--tm-border);
            border-radius: var(--tm-radius-sm);
            padding: 12px;
          }
          .shipping-option-wrapper--disabled {
            overflow: hidden;
            opacity: 0.65;
          }
          .coming-soon-overlay {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(128, 128, 128, 0.18);
            backdrop-filter: blur(2px);
            z-index: 2;
            cursor: not-allowed;
          }
          .coming-soon-overlay span {
            background: var(--tm-primary);
            color: #fff;
            padding: 7px 16px;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 1px;
          }

      .map-section {
        margin-top: 16px;
      }
      .map-section__header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--tm-text);
        margin-bottom: 8px;
        flex-wrap: wrap;
      }
      .map-section__header mat-icon {
        font-size: 1.2rem;
        width: 1.2rem;
        height: 1.2rem;
        color: var(--tm-primary);
      }
      .map-btn {
        height: 32px;
        font-size: 0.8rem;
        margin-left: auto;
      }
      .map-coords {
        background: rgba(0, 121, 107, 0.06);
        border: 1px solid rgba(0, 121, 107, 0.2);
        border-radius: var(--tm-radius-sm);
        padding: 10px 14px;
        font-size: 0.85rem;
        color: var(--tm-primary-dark);
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .map-clear {
        height: 28px;
        padding: 0 8px;
        font-size: 0.8rem;
        color: var(--tm-text-muted);
      }
      .map-hint {
        font-size: 0.85rem;
        color: var(--tm-text-muted);
        margin: 4px 0 0;
      }
      .addr-suggestions {
        margin-top: -8px;
        margin-bottom: 12px;
        border: 1px solid var(--tm-border);
        border-radius: var(--tm-radius-sm);
        background: var(--tm-surface);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        max-height: 220px;
        overflow-y: auto;
        z-index: 10;
        position: relative;
      }
      .addr-suggestion {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        width: 100%;
        padding: 10px 14px;
        border: none;
        background: transparent;
        text-align: left;
        cursor: pointer;
        font-size: 0.85rem;
        color: var(--tm-text);
        border-bottom: 1px solid var(--tm-border);
        transition: background 0.15s;
      }
      .addr-suggestion:last-child {
        border-bottom: none;
      }
      .addr-suggestion:hover {
        background: var(--tm-bg);
      }
      .addr-suggestion mat-icon {
        color: var(--tm-primary);
        font-size: 1.1rem;
        width: 1.1rem;
        height: 1.1rem;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .payment-info {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        background: var(--tm-bg);
        border-radius: var(--tm-radius-sm);
        padding: 16px;
      }
      .payment-info__icon {
        color: var(--tm-primary);
        flex-shrink: 0;
        margin-top: 2px;
      }
      .payment-info p {
        margin: 0;
        font-size: 0.88rem;
        line-height: 1.5;
        color: var(--tm-text-muted);
      }
      .checkout-error {
        display: flex;
        align-items: center;
        gap: 10px;
        background: #fce8e6;
        border-radius: var(--tm-radius-sm);
        padding: 12px 16px;
        margin-top: 16px;
        color: #c5221f;
        font-size: 0.9rem;
      }
      .checkout-error mat-icon {
        flex-shrink: 0;
      }
      .checkout-summary {
        background: var(--tm-surface);
        border: 1px solid var(--tm-border);
        border-radius: var(--tm-radius);
        padding: 24px;
        position: sticky;
        top: 84px;
      }
      .checkout-summary__title {
        font-size: 1.1rem;
        font-weight: 700;
        margin: 0 0 16px;
      }
      .checkout-summary__items {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 16px;
        max-height: 280px;
        overflow-y: auto;
      }
      .summary-item {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .summary-item__img {
        width: 48px;
        height: 48px;
        border-radius: var(--tm-radius-sm);
        object-fit: contain;
        background: var(--tm-bg);
        flex-shrink: 0;
      }
      .summary-item__info {
        flex: 1;
        min-width: 0;
      }
      .summary-item__name {
        font-size: 0.85rem;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .summary-item__qty {
        font-size: 0.8rem;
        color: var(--tm-text-muted);
      }
      .summary-item__price {
        font-weight: 700;
        font-size: 0.88rem;
        flex-shrink: 0;
      }
      .checkout-summary__row {
        display: flex;
        justify-content: space-between;
        padding: 8px 0;
        font-size: 0.9rem;
      }
      .checkout-summary__row--total {
        font-size: 1.1rem;
        font-weight: 700;
        padding-top: 12px;
      }
      .checkout-summary__row--total span:last-child {
        color: var(--tm-price);
      }
      .checkout-summary__pay-btn {
        width: 100%;
        height: 50px;
        margin-top: 20px;
        font-size: 1.5rem;
        font-weight: 400;
      }
      .checkout-summary__pay-btn mat-icon {
        height: 22px;
        font-size: 18px;
        display: inline-flex;
        vertical-align: middle;
      }
      .spin {
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        100% {
          transform: rotate(360deg);
        }
      }
      mat-divider {
        margin: 4px 0;
      }
      @media (max-width: 860px) {
        .checkout-layout {
          grid-template-columns: 1fr;
        }
        .checkout-summary {
          position: static;
          order: 1;
        }
        .checkout-form-side {
          order: 0;
        }
      }
      @media (max-width: 600px) {
        .form-grid {
          grid-template-columns: 1fr;
        }
        .checkout-section {
          padding: 16px;
        }
        .success-order-ref {
          width: 100%;
          gap: 14px;
          margin: 14px 0;
          flex-direction: column;
        }
      }
    `,
  ],
})
export class CheckoutComponent implements OnInit, OnDestroy {
  cart = inject(CartService);
  private paystack = inject(PaystackService);
  private orders = inject(OrderService);
  private readonly platformId = inject(PLATFORM_ID);

  firstName = "";
  lastName = "";
  email = "";
  phone = "";

  // shippingMethod: "pep_store" | "door_delivery" = "door_delivery";
  shippingMethod = signal<"pep_store" | "door_delivery">("door_delivery");
  pepStoreLocation = "";
  deliveryAddress = "";
  deliveryCity = "";
  deliveryPostalCode = "";
  mapLat = signal<number | null>(null);
  mapLng = signal<number | null>(null);
  showMap = signal(false);

  addressSuggestions = signal<GeoapifyPlace[]>([]);
  showSuggestions = signal(false);
  addressSearchSub: Subscription | null = null;
  private addressInput$ = new Subject<string>();

  processing = signal(false);
  errorMessage = signal("");
  orderSuccess = signal(false);
  successEmail = signal("");
  successReference = signal("");

  pepStores = signal<PepStore[]>([
    { name: "Pep-Store Cape Town CBD", address: "123 Long Street, Cape Town" },
    { name: "Pep-Store Johannesburg CBD", address: "45 Eloff Street, Johannesburg" },
    { name: "Pep-Store Durban Central", address: "78 West Street, Durban" },
    { name: "Pep-Store Pretoria CBD", address: "12 Church Street, Pretoria" },
    { name: "Pep-Store Port Elizabeth", address: "34 Main Road, Port Elizabeth" },
    { name: "Pep-Store Bloemfontein", address: "56 Kerk Street, Bloemfontein" },
  ]);

  shippingCost = computed(() => {
    return this.shippingMethod() === "door_delivery"
      ? Number(environment.doorDeliveryCost): Number(environment.pepStoreCost);
  });
  total = computed(() => this.cart.subtotal() + this.shippingCost());

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private geoapify = inject(GeoapifyService);

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.addressSearchSub = this.addressInput$
      .pipe(debounceTime(350))
      .subscribe((query) => this.searchAddresses(query));
  }

  ngOnDestroy(): void {
    this.addressSearchSub?.unsubscribe();
  }

  openMapPicker(): void {
    this.showMap.set(true);
  }

  closeMapPicker(): void {
    this.showMap.set(false);
  }

  onMapLocationSelected(place: GeoapifyPlace): void {
    this.mapLat.set(place.lat);
    this.mapLng.set(place.lon);
    this.deliveryAddress = place.formatted;
    this.deliveryCity = place.city || "";
    this.deliveryPostalCode = place.postcode || "";
    this.showMap.set(false);
  }

  clearMapLocation(): void {
    this.mapLat.set(null);
    this.mapLng.set(null);
  }

  onAddressInput(value: string): void {
    this.deliveryAddress = value;
    if (value && value.trim().length >= 3) {
      this.addressInput$.next(value);
    } else {
      this.addressSuggestions.set([]);
      this.showSuggestions.set(false);
    }
  }

  onAddressBlur(): void {
    setTimeout(() => this.showSuggestions.set(false), 200);
  }

  private async searchAddresses(query: string): Promise<void> {
    if (!this.isBrowser) return;
    const results = await this.geoapify.autocomplete(query, 6);
    this.addressSuggestions.set(results);
    this.showSuggestions.set(results.length > 0);
  }

  selectAddress(place: GeoapifyPlace): void {
    this.mapLat.set(place.lat);
    this.mapLng.set(place.lon);
    this.deliveryAddress = place.formatted;
    this.showSuggestions.set(false);
    this.addressSuggestions.set([]);
    this.deliveryCity = place.city || "";
    this.deliveryPostalCode = place.postcode || "";
  }

  async onSubmit(): Promise<void> {
    // Prevent duplicate orders if the customer clicks more than once.
    if (this.processing()) return;

    this.errorMessage.set("");

    if (this.cart.totalItems() <= 0) {
      this.errorMessage.set("Your cart is empty. Please add products before checking out.");
      return;
    }

    if (this.shippingMethod() === "pep_store" && !this.pepStoreLocation.trim()) {
      this.errorMessage.set(
        "Please select a Pep-Store location for collection.",
      );
      return;
    }

    if (
      this.shippingMethod() === "door_delivery" &&
      (!this.deliveryAddress.trim() ||
        !this.deliveryCity.trim() ||
        !this.deliveryPostalCode.trim())
    ) {
      this.errorMessage.set("Please fill in all delivery address fields.");
      return;
    }

    this.processing.set(true);

    const payload: CreateOrderPayload = {
      first_name: this.firstName.trim(),
      last_name: this.lastName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim(),
      shipping_method: this.shippingMethod(),
      pep_store_location:
        this.shippingMethod() === "pep_store" ? this.pepStoreLocation.trim() : null,
      delivery_address:
        this.shippingMethod() === "door_delivery" ? this.deliveryAddress.trim() : null,
      delivery_city:
        this.shippingMethod() === "door_delivery" ? this.deliveryCity.trim() : null,
      delivery_postal_code:
        this.shippingMethod() === "door_delivery"
          ? this.deliveryPostalCode.trim()
          : null,
      delivery_latitude:
        this.shippingMethod() === "door_delivery" ? this.mapLat() : null,
      delivery_longitude:
        this.shippingMethod() === "door_delivery" ? this.mapLng() : null,
      items: this.cart.cartItems().map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        image_url: item.image_url,
      })),
    };

    let result: Awaited<ReturnType<OrderService["createOrder"]>>;

    try {
      result = await this.orders.createOrder(payload);
    } catch (error) {
      console.error("Could not create checkout order:", error);
      this.processing.set(false);
      this.errorMessage.set(
        "We could not start your checkout. Please try again. If you were charged, contact us before attempting another payment.",
      );
      return;
    }

    if (
      !result.success ||
      !result.access_code ||
      !result.reference ||
      !result.checkout_token
    ) {
      this.processing.set(false);
      this.errorMessage.set(
        result.error || "Could not start payment. Please try again.",
      );
      return;
    }

    // Keep the checkout token in memory only. Never put it in the URL
    // or browser storage.
    const reference = result.reference;
    const checkoutToken = result.checkout_token;

    // Paystack can invoke more than one callback (for example, success
    // followed by close). Only let the first callback control this checkout.
    let callbackHandled = false;

    try {
      await this.paystack.resumeTransaction(result.access_code, {
        onSuccess: async (paymentReference: string) => {
          if (callbackHandled) return;
          callbackHandled = true;

          // A successful callback must belong to the order we just created.
          if (paymentReference !== reference) {
            await this.reconcilePayment(reference, checkoutToken);
            return;
          }

          try {
            const verification =
              await this.orders.verifyPayment(reference);

            if (verification.success) {
              this.markOrderSuccessful(reference);
            } else {
              await this.reconcilePayment(reference, checkoutToken);
            }
          } catch (error) {
            console.error("Payment verification request failed:", error);
            await this.reconcilePayment(reference, checkoutToken);
          }
        },

        onClose: async () => {
          if (callbackHandled) return;
          callbackHandled = true;
          await this.reconcilePayment(reference, checkoutToken);
        },

        onError: async (message: string) => {
          if (callbackHandled) return;
          callbackHandled = true;

          await this.reconcilePayment(reference, checkoutToken);

          if (!this.orderSuccess() && !this.errorMessage()) {
            this.errorMessage.set(
              message || "Unable to load Paystack checkout.",
            );
          }
        },
      });
    } catch (error) {
      console.error("Could not open Paystack checkout:", error);

      if (!callbackHandled) {
        callbackHandled = true;
        await this.reconcilePayment(reference, checkoutToken);
      }
    }
  }

  private markOrderSuccessful(reference: string): void {
    this.processing.set(false);
    this.errorMessage.set("");
    this.cart.clearCart();
    this.orderSuccess.set(true);
    this.successEmail.set(this.email);
    this.successReference.set(reference);
  }

  private async reconcilePayment(
    reference: string,
    checkoutToken: string,
  ): Promise<void> {
    try {
      const result = await this.orders.cancelOrder(reference, checkoutToken);

      this.processing.set(false);

      if (!result.success) {
        this.errorMessage.set(
          "We could not confirm your payment status. Please contact us before attempting another payment.",
        );
        return;
      }

      switch (result.payment_status) {
        case "paid":
          this.markOrderSuccessful(reference);
          break;

        case "pending":
          this.errorMessage.set(
            "Your payment is still being processed. Please wait before attempting another payment.",
          );
          break;

        case "cancelled":
          this.errorMessage.set(
            "Payment was cancelled. You can try again later.",
          );
          break;

        case "failed":
          this.errorMessage.set("Payment failed. You can try again later.");
          break;

        case "refunded":
          this.errorMessage.set(
            "This payment has been refunded. Please contact us if you need assistance.",
          );
          break;

        default:
          this.errorMessage.set(
            "We could not determine your payment status. Please contact us.",
          );
      }
    } catch (error) {
      console.error("Payment reconciliation request failed:", error);
      this.processing.set(false);
      this.errorMessage.set(
        "We could not confirm your payment status. Please contact us before attempting another payment.",
      );
    }
  }
}
