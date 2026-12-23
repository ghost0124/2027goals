import { Component, ElementRef, EventEmitter, inject, Input, Output, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Goal } from '../../model/goal';
import { DatabaseService } from '../../../DB/database.service';

@Component({
  selector: 'app-goal-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './goal-list.html',
  styleUrl: './goal-list.css',
})
export class GoalList {
  private db = inject(DatabaseService);

  @Input() goals: Goal[] = [];
  @Output() goalDeleted = new EventEmitter<string>();
  @Output() goalUpdated = new EventEmitter<Goal>();

  @ViewChild('deleteDialog') deleteDialog!: ElementRef<HTMLDialogElement>;

  pendingDelete = signal<Goal | null>(null);
  deletingId = signal<string | null>(null);
  deleteError = signal('');
  updatingId = signal<string | null>(null);
  updateError = signal('');

  openDeleteConfirmation(goal: Goal, event: MouseEvent): void {
    event.stopPropagation();
    this.pendingDelete.set(goal);
    this.deleteError.set('');
    this.deleteDialog.nativeElement.showModal();
  }

  cancelDelete(): void {
    if (this.deletingId()) {
      return;
    }

    this.deleteDialog.nativeElement.close();
    this.pendingDelete.set(null);
    this.deleteError.set('');
  }

  async confirmDelete(): Promise<void> {
    const goal = this.pendingDelete();
    if (!goal || this.deletingId()) {
      return;
    }

    this.deletingId.set(goal.id);
    this.deleteError.set('');

    try {
      const { data, error } = await this.db.deleteGoal(goal.id);

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('The goal was not deleted. Check the database delete policy.');
      }

      this.goalDeleted.emit(String(data.id));
      this.deleteDialog.nativeElement.close();
      this.pendingDelete.set(null);
    } catch (error) {
      this.deleteError.set(this.describeError(error));
    } finally {
      this.deletingId.set(null);
    }
  }

  private describeError(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
      return String(error.message);
    }

    return 'Could not delete this goal. Please try again.';
  }

  async toggleGoal(goal: Goal): Promise<void> {
    if (this.updatingId()) {
      return;
    }

    const completed = !goal.completed;
    this.updatingId.set(goal.id);
    this.updateError.set('');

    try {
      const { data, error } = await this.db.updateGoal(goal.id, { completed });

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('No goal was updated. Check the goal ID and the table UPDATE policy.');
      }

      this.goalUpdated.emit({ ...goal, ...data, completed });
    } catch (error) {
      this.updateError.set(this.describeError(error));
    } finally {
      this.updatingId.set(null);
    }
  }
}
