import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="confirm" [class.confirm--danger]="data.danger">
      <mat-icon class="confirm__icon">{{ data.danger ? 'warning_amber' : 'help_outline' }}</mat-icon>
      <h2 mat-dialog-title>{{ data.title }}</h2>
      <mat-dialog-content>
        <p>{{ data.message }}</p>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button (click)="close(false)">Cancel</button>
        <button mat-flat-button (click)="close(true)" class="confirm__btn">{{ data.confirmLabel ?? 'Confirm' }}</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [
    `
      .confirm {
        max-width: 420px;
      }
      .confirm__icon {
        float: right;
        margin: 4px 4px 0 12px;
        color: #ef6c00;
      }
      .confirm--danger .confirm__icon {
        color: #c62828;
      }
      h2 {
        font-size: 1.1rem;
        font-weight: 600;
        padding-right: 40px;
      }
      p {
        margin: 0;
        color: #455a64;
        line-height: 1.5;
      }
      .confirm__btn {
        background: #00796b;
      }
      .confirm--danger .confirm__btn {
        background: #c62828;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  private ref = inject<MatDialogRef<ConfirmDialogComponent>>(MatDialogRef);

  close(result: boolean): void {
    this.ref.close(result);
  }
}
