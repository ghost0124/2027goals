import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';

import {
  AbstractControl,
  FormControl,
  ValidationErrors,
  ValidatorFn,
  ReactiveFormsModule
} from '@angular/forms';
import { DatabaseService } from '../../../DB/database.service';

export type InputType = 'user' | 'goal';


@Component({
  selector: 'app-duplicate-check-input',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './duplicate-check-input.html',
  styleUrl: './duplicate-check-input.css',
})
export class DuplicateCheckInput implements OnChanges {

  private db = inject(DatabaseService);

  @Input() type: InputType = 'goal';

  @Input() userId: string | null = null;

  @Input() placeholder = 'Enter goal...';

  @Input() label = 'Goal';

  @Output() valueSubmitted = new EventEmitter<string>();

  itemControl = new FormControl('', {
    validators: [this.duplicateValidator()]
  });

  existingItems: string[] = [];
  loading = false;
  private itemsLoaded = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['type'] || changes['userId']) {
      this.itemsLoaded = false;
      this.existingItems = [];
      this.itemControl.updateValueAndValidity();
    }
  }

  async loadExistingItems() {
    if (this.itemsLoaded || this.loading) {
      return;
    }

    const requestedUserId = this.userId;
    if (this.type === 'goal' && !requestedUserId) {
      return;
    }

    this.loading = true;

    try {
      if (this.type === 'user') {
        const { data, error } = await this.db.getUsers();

        if (!error) {
          this.existingItems = (data ?? []).map(user => {
            const username = user.username ?? user.User;
            return typeof username === 'string'
              ? username.trim().toLowerCase()
              : '';
          });
          this.itemsLoaded = true;
        }
      } else if (requestedUserId) {
        const { data, error } = await this.db.getUserGoals(requestedUserId);

        if (!error && requestedUserId === this.userId) {
          this.existingItems = this.normalizeGoalNames(data ?? []);
          this.itemsLoaded = true;
        }
      }
    } finally {
      this.loading = false;
      this.itemControl.updateValueAndValidity();
    }
  }

  private duplicateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {

      const value = control.value?.trim().toLowerCase();

      if (!value) {
        return null;
      }

      const exists = this.existingItems.includes(value);

      return exists ? { duplicate: true } : null;
    };
  }

  async submitValue() {
    const value = this.itemControl.value?.trim();

    if (!value || !this.itemControl.valid) {
      return;
    }

    if (this.type === 'goal') {
      const requestedUserId = this.userId;
      if (!requestedUserId || this.loading) {
        return;
      }

      this.loading = true;
      try {
        const { data, error } = await this.db.getUserGoals(requestedUserId);

        if (error || requestedUserId !== this.userId) {
          return;
        }

        this.existingItems = this.normalizeGoalNames(data ?? []);
        this.itemsLoaded = true;
        this.itemControl.updateValueAndValidity();

        if (!this.itemControl.valid || this.itemControl.value?.trim() !== value) {
          return;
        }
      } finally {
        this.loading = false;
      }
    }

    this.valueSubmitted.emit(value);
    this.itemControl.reset();
  }

  private normalizeGoalNames(goals: Array<{ goal?: string | null }>): string[] {
    return goals.flatMap(goal =>
      typeof goal.goal === 'string' ? [goal.goal.trim().toLowerCase()] : []
    );
  }

  get isDuplicate(): boolean {
    return this.itemControl.hasError('duplicate');
  }
}
