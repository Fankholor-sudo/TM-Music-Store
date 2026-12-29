import { Component, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatCardModule } from "@angular/material/card";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSelectModule } from "@angular/material/select";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatChipsModule } from "@angular/material/chips";
import { MatTooltipModule } from "@angular/material/tooltip";
import { Category, Product } from "@/app/models/product.model";
import { AdminDataService } from "../../services/admin-data.service";

@Component({
  selector: "app-admin-product-form",
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatChipsModule,
    MatTooltipModule,
  ],
  template: `
    <div class="form-header">
      <a
        mat-icon-button
        routerLink="/mh-console/products"
        aria-label="Back to products"
        matTooltip="Back"
      >
        <mat-icon>arrow_back</mat-icon>
      </a>
      <h1>{{ isEdit ? "Edit product" : "New product" }}</h1>
    </div>

    @if (pageLoading()) {
      <div class="state state--loading"><mat-spinner diameter="36" /></div>
    } @else {
      <mat-card class="form-card">
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-grid">
            <div class="form-main">
              <mat-form-field appearance="outline" class="full">
                <mat-label>Product name</mat-label>
                <input
                  matInput
                  formControlName="name"
                  required
                  maxlength="120"
                  (input)="autoSlug()"
                />
                @if (
                  form.controls.name.touched &&
                  form.controls.name.hasError("required")
                ) {
                  <mat-error>Name is required</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline" class="full">
                <mat-label>Slug (URL)</mat-label>
                <input matInput formControlName="slug" required />
                @if (
                  form.controls.slug.touched &&
                  form.controls.slug.hasError("required")
                ) {
                  <mat-error>Slug is required</mat-error>
                }
              </mat-form-field>

              <div class="row">
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>Brand</mat-label>
                  <input matInput formControlName="brand" required />
                  @if (
                    form.controls.brand.touched &&
                    form.controls.brand.hasError("required")
                  ) {
                    <mat-error>Brand is required</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>Category</mat-label>
                  <mat-select panelClass="admin-status-select-panel" formControlName="category_id">
                    <mat-option [value]="null">None</mat-option>
                    @for (cat of categories(); track cat.id) {
                      <mat-option [value]="cat.id">{{ cat.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" class="full tall">
                <mat-label>Description</mat-label>
                <textarea
                  matInput
                  formControlName="description"
                  rows="6"
                  required
                ></textarea>
                @if (
                  form.controls.description.touched &&
                  form.controls.description.hasError("required")
                ) {
                  <mat-error>Description is required</mat-error>
                }
              </mat-form-field>

              <div class="row">
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>Price (ZAR)</mat-label>
                  <input
                    matInput
                    type="number"
                    formControlName="price"
                    min="0"
                    step="0.01"
                    required
                  />
                  @if (
                    form.controls.price.touched &&
                    form.controls.price.hasError("required")
                  ) {
                    <mat-error>Price is required</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>Availability</mat-label>
                  <mat-select panelClass="admin-status-select-panel" formControlName="availability">
                    @for (a of availabilityOptions; track a) {
                      <mat-option [value]="a">{{ a }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="specs-block">
                <div class="specs-block__header">
                  <strong>Specifications</strong>
                  <button mat-button type="button" (click)="addSpec()">
                    <mat-icon>add</mat-icon> Add row
                  </button>
                </div>
                @for (spec of specRows(); track $index) {
                  <div class="spec-row">
                    <mat-form-field
                      appearance="outline"
                      subscriptSizing="dynamic"
                    >
                      <mat-label>Label</mat-label>
                      <input
                        matInput
                        [value]="spec.key"
                        (input)="
                          updateSpec(
                            $index,
                            $any($event.target).value,
                            spec.value
                          )
                        "
                      />
                    </mat-form-field>
                    <mat-form-field
                      appearance="outline"
                      subscriptSizing="dynamic"
                    >
                      <mat-label>Value</mat-label>
                      <input
                        matInput
                        [value]="spec.value"
                        (input)="
                          updateSpec(
                            $index,
                            spec.key,
                            $any($event.target).value
                          )
                        "
                      />
                    </mat-form-field>
                    <button
                      mat-icon-button
                      type="button"
                      (click)="removeSpec($index)"
                      aria-label="Remove specification"
                    >
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                }
                @if (specRows().length === 0) {
                  <p class="specs-empty">No specifications added.</p>
                }
              </div>
            </div>

            <div class="form-side">
              <div class="side-block">
                <strong>Images</strong>
                <div
                  class="upload-box"
                  (click)="imageInput.click()"
                  (keydown.enter)="imageInput.click()"
                  tabindex="0"
                  role="button"
                  aria-label="Upload image"
                >
                  <mat-icon>cloud_upload</mat-icon>
                  <span>Upload main image</span>
                  <small>JPG, PNG or WebP up to 4 MB</small>
                </div>
                <input
                  #imageInput
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  (change)="onImageSelected($event)"
                />
                @if (uploading()) {
                  <div class="uploading">
                    <mat-spinner diameter="22" /> Uploading…
                  </div>
                }
                @if (imageUrl()) {
                  <div class="image-preview">
                    <img [src]="imageUrl()" alt="Main product image" />
                    <button
                      mat-icon-button
                      type="button"
                      class="image-preview__remove"
                      (click)="clearImage()"
                      aria-label="Remove image"
                    >
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                }
                @if (
                  form.controls.image_url.touched &&
                  form.controls.image_url.hasError("required")
                ) {
                  <p class="field-error">A main image is required</p>
                }
                <div class="additional-images">
                  <strong>Additional images</strong>
                  <p class="side-hint">
                    Upload extra product images to display in the product
                    gallery.
                  </p>

                  <div
                    class="upload-box additional-upload"
                    (click)="additionalImagesInput.click()"
                    (keydown.enter)="additionalImagesInput.click()"
                    tabindex="0"
                    role="button"
                    aria-label="Upload additional images"
                  >
                    <mat-icon>add_photo_alternate</mat-icon>
                    <span>Upload additional images</span>
                    <small>Select multiple images</small>
                  </div>

                  <input
                    #additionalImagesInput
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    hidden
                    (change)="onAdditionalImagesSelected($event)"
                  />

                  @if (uploadingAdditional()) {
                    <div class="uploading">
                      <mat-spinner diameter="22" />
                      Uploading additional images…
                    </div>
                  }

                  @if (additionalImages().length > 0) {
                    <div class="additional-images__grid">
                      @for (image of additionalImages(); track $index) {
                        <div class="additional-image">
                          <img
                            [src]="image"
                            [alt]="'Additional product image ' + ($index + 1)"
                          />

                          <button
                            mat-icon-button
                            type="button"
                            class="additional-image__remove"
                            (click)="removeAdditionalImage($index)"
                            [attr.aria-label]="
                              'Remove additional image ' + ($index + 1)
                            "
                          >
                            <mat-icon>close</mat-icon>
                          </button>
                        </div>
                      }
                    </div>
                  } @else {
                    <p class="specs-empty">
                      No additional images uploaded yet.
                    </p>
                  }
                </div>
              </div>

              <div class="side-block">
                <strong>Visibility & feature</strong>
                <div class="toggle-row">
                  <mat-slide-toggle formControlName="published"
                    >Published</mat-slide-toggle
                  >
                </div>
                <div class="toggle-row">
                  <mat-slide-toggle formControlName="featured"
                    >Featured on home page</mat-slide-toggle
                  >
                </div>
              </div>
            </div>
          </div>

          @if (error()) {
            <div class="form-error" role="alert">
              <mat-icon>error_outline</mat-icon> {{ error() }}
            </div>
          }

          <div class="form-actions">
            <button mat-button type="button" routerLink="/mh-console/products">
              Cancel
            </button>
            <button
              mat-flat-button
              class="save-btn"
              type="submit"
              [disabled]="saving() || uploading() || uploadingAdditional()"
            >
              @if (saving()) {
                <mat-spinner color="accent" diameter="18" />
              } @else {
                <mat-icon>save</mat-icon>
              }
              @if (!saving()) {
                <span>{{ isEdit ? "Save changes" : "Create product" }}</span>
              }
            </button>
          </div>
        </form>
      </mat-card>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        color: var(--admin-text);
      }

      .form-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 20px;
        color: var(--admin-text);
      }

      .form-header a {
        color: var(--admin-text);
      }

      h1 {
        font-size: 1.5rem;
        font-weight: 700;
        margin: 0;
        color: var(--admin-text);
      }

      .form-card {
        padding: 24px;
        background: var(--admin-surface);
        color: var(--admin-text);
        border: 1px solid var(--admin-border);
        border-radius: 14px;
        box-shadow: none;
      }

      .form-grid {
        display: grid;
        grid-template-columns: 1.6fr 1fr;
        gap: 28px;
      }

      .full {
        width: 100%;
        margin-bottom: 8px;
      }

      .tall textarea {
        min-height: 140px;
      }

      .row {
        display: flex;
        gap: 12px;
      }

      .grow {
        flex: 1;
        width: 100%;
        margin-bottom: 8px;
      }

      .specs-block,
      .side-block {
        border: 1px solid var(--admin-border);
        background: var(--admin-surface);
        color: var(--admin-text);
        border-radius: 10px;
        padding: 16px;
      }

      .specs-block {
        margin-top: 8px;
      }

      .specs-block__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }

      .specs-block__header strong,
      .side-block strong {
        color: var(--admin-text);
      }

      .spec-row {
        display: grid;
        grid-template-columns: 1fr 1fr auto;
        gap: 8px;
        align-items: center;
        margin-bottom: 16px;
      }

      .spec-row mat-form-field {
        width: 100%;
      }

      .specs-empty,
      .side-hint,
      .uploading {
        color: var(--admin-muted);
        font-size: 0.85rem;
      }

      .specs-empty {
        margin: 4px 0 0;
      }

      .form-side {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .side-block strong {
        display: block;
        margin-bottom: 12px;
      }

      .upload-box {
        border: 2px dashed var(--admin-border);
        border-radius: 8px;
        padding: 22px;
        text-align: center;
        cursor: pointer;
        color: var(--admin-muted);
        background: var(--admin-bg);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        transition:
          border-color 0.15s ease,
          background 0.15s ease;
      }

      .upload-box:hover {
        border-color: var(--admin-accent);
        background: var(--admin-accent-soft);
      }

      .upload-box small {
        font-size: 0.72rem;
        color: var(--admin-muted);
      }

      .uploading {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
      }

      .image-preview {
        position: relative;
        margin-top: 12px;
      }

      .image-preview img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 8px;
        display: block;
      }

      .image-preview__remove {
        position: absolute;
        top: 4px;
        right: 4px;
        background: var(--admin-surface);
        color: var(--admin-text);
      }

      .additional-images {
        margin-top: 18px;
      }

      .additional-images > strong {
        display: block;
        color: var(--admin-text);
        margin-bottom: 6px;
      }

      .additional-upload {
        margin-top: 10px;
      }

      .additional-images__grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-top: 14px;
      }

      .additional-image {
        position: relative;
        aspect-ratio: 1;
        border: 1px solid var(--admin-border);
        background: var(--admin-bg);
        border-radius: 8px;
        overflow: hidden;
      }

      .additional-image img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
      }

      .additional-image__remove {
        position: absolute;
        top: 3px;
        right: 3px;
        background: var(--admin-surface);
        color: var(--admin-text);
      }

      .field-error {
        color: #dc2626;
        font-size: 0.75rem;
        margin: 4px 0 0;
      }

      .side-hint {
        margin: 10px 0 0;
        line-height: 1.4;
        font-size: 0.75rem;
      }

      .toggle-row {
        padding: 4px 0;
        color: var(--admin-text);
      }

      .form-error {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(220, 38, 38, 0.1);
        color: #dc2626;
        border: 1px solid rgba(220, 38, 38, 0.25);
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 0.85rem;
        margin-top: 16px;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 20px;
      }

      .form-actions button:not(.save-btn) {
        color: var(--admin-text);
      }

      .save-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--admin-accent) !important;
        color: #fff !important;
        gap: 6px;
      }

      .state {
        padding: 32px;
        text-align: center;
        color: var(--admin-muted);
      }

      .state--loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }

      /* Angular Material form controls */

      :host ::ng-deep .form-card .mat-mdc-text-field-wrapper {
        background: var(--admin-bg);
      }

      :host ::ng-deep .form-card input.mat-mdc-input-element,
      :host ::ng-deep .form-card textarea.mat-mdc-input-element {
        color: var(--admin-text) !important;
        caret-color: var(--admin-accent);
      }

      :host ::ng-deep .form-card input::placeholder,
      :host ::ng-deep .form-card textarea::placeholder {
        color: var(--admin-muted) !important;
        opacity: 1;
      }

      :host ::ng-deep .form-card .mat-mdc-floating-label,
      :host ::ng-deep .form-card .mat-mdc-select-value,
      :host ::ng-deep .form-card .mat-mdc-select-arrow {
        color: var(--admin-muted) !important;
      }

      :host
        ::ng-deep
        .form-card
        .mat-mdc-form-field.mat-focused
        .mat-mdc-floating-label {
        color: var(--admin-accent) !important;
      }

      :host ::ng-deep .form-card .mdc-notched-outline__leading,
      :host ::ng-deep .form-card .mdc-notched-outline__notch,
      :host ::ng-deep .form-card .mdc-notched-outline__trailing {
        border-color: var(--admin-border) !important;
      }

      :host ::ng-deep .form-card .mat-mdc-form-field-icon-prefix,
      :host ::ng-deep .form-card .mat-mdc-form-field-icon-suffix {
        color: var(--admin-muted);
      }

      :host ::ng-deep .form-card .mat-mdc-slide-toggle .mdc-label {
        color: var(--admin-text);
      }

      :host ::ng-deep .form-card .mat-mdc-button:not(.save-btn) {
        color: var(--admin-accent);
      }

      @media (max-width: 860px) {
        .form-grid {
          grid-template-columns: 1fr;
        }

        .row {
          flex-direction: column;
          gap: 0;
        }
      }

      @media (max-width: 600px) {
        .form-card {
          padding: 16px;
        }

        .spec-row {
          grid-template-columns: 1fr 1fr auto;
          gap: 5px;
        }

        .form-actions {
          flex-wrap: wrap;
        }
      }
    `,
  ],
})
export class AdminProductFormComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private data = inject(AdminDataService);

  isEdit = false;
  private productId: string | null = null;
  private slugTouched = false;

  pageLoading = signal(true);
  saving = signal(false);
  uploading = signal(false);
  error = signal<string | null>(null);
  categories = signal<Category[]>([]);
  imageUrl = signal("");
  specRows = signal<{ key: string; value: string }[]>([]);
  additionalImages = signal<string[]>([]);
  uploadingAdditional = signal(false);

  readonly availabilityOptions = [
    "In Stock",
    "Low Stock",
    "Out of Stock",
    "Pre-Order",
  ];

  form = this.fb.nonNullable.group({
    name: ["", [Validators.required, Validators.maxLength(120)]],
    slug: ["", [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    brand: ["", [Validators.required, Validators.maxLength(80)]],
    category_id: <string | null>null,
    description: ["", [Validators.required]],
    price: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    availability: ["In Stock", [Validators.required]],
    image_url: ["", [Validators.required]],
    published: [true],
    featured: [false],
  });

  constructor() {
    this.form.controls.slug.valueChanges.subscribe(() => {
      this.slugTouched = true;
    });
    this.init();
  }

  private async init(): Promise<void> {
    try {
      const cats = await this.data.getCategories();
      this.categories.set(cats);

      const id = this.route.snapshot.paramMap.get("id");
      if (id) {
        this.isEdit = true;
        this.productId = id;
        const product = await this.data.getProduct(id);
        if (!product) {
          this.error.set("Product not found");
          this.pageLoading.set(false);
          return;
        }
        this.form.patchValue({
          name: product.name,
          slug: product.slug,
          brand: product.brand,
          category_id: product.category_id,
          description: product.description,
          price: Number(product.price),
          availability: product.availability,
          image_url: product.image_url,
          published:
            (product as Product & { published?: boolean }).published ?? true,
          featured: product.featured,
        });
        this.imageUrl.set(product.image_url);
        this.additionalImages.set(product.additional_images ?? []);
        this.specRows.set(
          Object.entries(product.specifications ?? {}).map(([key, value]) => ({
            key,
            value: String(value),
          })),
        );
        this.slugTouched = true;
      }
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not load the product",
      );
    } finally {
      this.pageLoading.set(false);
    }
  }

  autoSlug(): void {
    if (!this.slugTouched) {
      this.form.controls.slug.setValue(
        this.data.slugify(this.form.controls.name.value),
      );
    }
  }

  addSpec(): void {
    this.specRows.update((rows) => [...rows, { key: "", value: "" }]);
  }

  removeSpec(index: number): void {
    this.specRows.update((rows) => rows.filter((_, i) => i !== index));
  }

  updateSpec(index: number, key: string, value: string): void {
    this.specRows.update((rows) =>
      rows.map((r, i) => (i === index ? { key, value } : r)),
    );
  }

  async onImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      this.error.set("Image must be smaller than 4 MB");
      input.value = "";
      return;
    }
    this.error.set(null);
    this.uploading.set(true);
    try {
      const url = await this.data.uploadProductImage(file);
      this.imageUrl.set(url);
      this.form.controls.image_url.setValue(url);
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not upload the image",
      );
    } finally {
      this.uploading.set(false);
      input.value = "";
    }
  }

  clearImage(): void {
    this.imageUrl.set("");
    this.form.controls.image_url.setValue("");
  }

  async onAdditionalImagesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (!files.length) return;

    const validFiles = files.filter((file) =>
      ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    );

    if (validFiles.length !== files.length) {
      this.error.set("Only JPG, PNG and WebP images are allowed");
    } else {
      this.error.set(null);
    }

    const oversized = validFiles.some((file) => file.size > 4 * 1024 * 1024);

    if (oversized) {
      this.error.set("Each additional image must be smaller than 4 MB");
      input.value = "";
      return;
    }

    this.uploadingAdditional.set(true);

    try {
      for (const file of validFiles) {
        const url = await this.data.uploadProductImage(file);
        this.additionalImages.update((images) => [...images, url]);
      }
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not upload additional images",
      );
    } finally {
      this.uploadingAdditional.set(false);
      input.value = "";
    }
  }

  removeAdditionalImage(index: number): void {
    this.additionalImages.update((images) =>
      images.filter((_, i) => i !== index),
    );
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    this.saving.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const specifications: Record<string, string> = {};
    for (const spec of this.specRows()) {
      const key = spec.key.trim();
      if (key) specifications[key] = spec.value.trim();
    }

    const values = {
      name: raw.name.trim(),
      slug: raw.slug.trim(),
      brand: raw.brand.trim(),
      category_id: raw.category_id,
      description: raw.description.trim(),
      price: Number(raw.price),
      availability: raw.availability,
      image_url: raw.image_url,
      additional_images: this.additionalImages(),
      published: raw.published,
      featured: raw.featured,
      specifications,
    };

    try {
      if (this.isEdit && this.productId) {
        await this.data.updateProduct(this.productId, values);
      } else {
        await this.data.createProduct(values);
      }
      this.router.navigate(["/mh-console/products"]);
    } catch (e) {
      this.error.set(
        e instanceof Error ? e.message : "Could not save the product",
      );
      this.saving.set(false);
    }
  }
}
