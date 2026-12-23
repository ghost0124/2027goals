import { Component, inject, signal } from '@angular/core';
import {
  InputConfigurationComponent,
  InputConfiguration
} from './components/input-configuration/input-configuration';
import { DuplicateCheckInput } from './components/duplicate-check-input/duplicate-check-input';
import { DatabaseService } from '../DB/database.service';
import { Goal } from './model/goal';

@Component({
  selector: 'app-root',
  imports: [InputConfigurationComponent, DuplicateCheckInput],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('2027-goals');

  currentConfiguration = signal<InputConfiguration | null>(null);

  onConfigurationChange(config: InputConfiguration): void {
    this.currentConfiguration.set(config);

    console.log('Selected user:', config.selectedUser);
    console.log('Recipient:', config.recipientId);
    console.log('Source users:', config.sourceUserIds);
  }

   getValue(value: string): void {
    console.log('Received value:', value);
  }

  private db = inject(DatabaseService);
  goals = signal<Goal[]>([]);
  goalError = signal('');
  goalSuccess = signal('');
  goalPending = signal('');

  async ngOnInit() {
    const { data: goals, error: goalsError } = await this.db.getGoals();

    if (goalsError) {
      this.goalError.set('Could not load goals.');
    } else {
      this.goals.set((goals ?? []) as Goal[]);
    }
  }

  private describeError(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
      return String(error.message);
    }

    return 'Could not save the user. Please try again.';
  }

  async addGoal(value: string): Promise<void> {
    this.goalError.set('');
    this.goalSuccess.set('');

    const userId = this.currentConfiguration()?.recipientId;
    if (!userId) {
      this.goalError.set('Select a user before adding a goal.');
      return;
    }

    this.goalPending.set('Saving goal...');

    try {
      const currentUserGoals = this.goals().filter(
        goal => String(goal.user_id) === userId
      );
      const position = currentUserGoals.reduce(
        (max, goal) => Math.max(max, goal.position ?? -1),
        -1
      ) + 1;

      const { data, error } = await this.db.createGoal({
        goal: value.trim(),
        user_id: userId,
        position,
      });

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('The database did not return the created goal.');
      }

      this.goals.update(goals => [...goals, data as Goal]);
      this.goalSuccess.set(`Added goal "${value.trim()}".`);
    } catch (error) {
      console.error('Unable to create goal:', error);
      this.goalError.set(this.describeError(error));
    } finally {
      this.goalPending.set('');
    }
  }

  removeGoal(goalId: string): void {
    this.goals.update(goals => goals.filter(goal => String(goal.id) !== goalId));
  }

  updateGoal(updatedGoal: Goal): void {
    this.goals.update(goals => goals.map(goal =>
      String(goal.id) === String(updatedGoal.id)
        ? { ...goal, ...updatedGoal }
        : goal
    ));
  }
}
